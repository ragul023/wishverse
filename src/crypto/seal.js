import { bytesToBase64, base64ToBytes, exportPublicKey, importPublicKey } from "./keys.js";

const subtle = () => globalThis.crypto.subtle;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const HKDF_INFO = encoder.encode("WishVerse-2027-E2EE");
const HKDF_SALT = new Uint8Array(32);

async function deriveMessageKey(privateKey, publicKey) {
  const sharedBits = await subtle().deriveBits(
    { name: "ECDH", public: publicKey },
    privateKey,
    256,
  );
  const hkdfBase = await subtle().importKey("raw", sharedBits, "HKDF", false, ["deriveKey"]);
  return subtle().deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: HKDF_SALT,
      info: HKDF_INFO,
    },
    hkdfBase,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptWish(recipientPublicKeyJwk, payload, media = {}) {
  const recipientPub = await importPublicKey(recipientPublicKeyJwk);
  const ephemeral = await subtle().generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  );
  const aesKey = await deriveMessageKey(ephemeral.privateKey, recipientPub);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const plaintextBytes = encoder.encode(JSON.stringify(payload));
  const ciphertext = await subtle().encrypt({ name: "AES-GCM", iv }, aesKey, plaintextBytes);

  const result = {
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
    iv: bytesToBase64(iv),
    ephemeralPublicKey: await exportPublicKey(ephemeral.publicKey),
  };

  if (media.photoBytes) {
    const photoIv = globalThis.crypto.getRandomValues(new Uint8Array(12));
    const encryptedPhoto = await subtle().encrypt(
      { name: "AES-GCM", iv: photoIv },
      aesKey,
      media.photoBytes,
    );
    result.encryptedPhoto = new Uint8Array(encryptedPhoto);
    result.photoIv = bytesToBase64(photoIv);
  }

  if (media.voiceBytes) {
    const voiceIv = globalThis.crypto.getRandomValues(new Uint8Array(12));
    const encryptedVoice = await subtle().encrypt(
      { name: "AES-GCM", iv: voiceIv },
      aesKey,
      media.voiceBytes,
    );
    result.encryptedVoice = new Uint8Array(encryptedVoice);
    result.voiceIv = bytesToBase64(voiceIv);
  }

  return result;
}

export async function decryptWish(
  recipientPrivateKey,
  ephemeralPublicKeyJwk,
  ciphertextBase64,
  ivBase64,
) {
  const ephemeralPub = await importPublicKey(ephemeralPublicKeyJwk);
  const aesKey = await deriveMessageKey(recipientPrivateKey, ephemeralPub);
  const plaintextBuffer = await subtle().decrypt(
    { name: "AES-GCM", iv: base64ToBytes(ivBase64) },
    aesKey,
    base64ToBytes(ciphertextBase64),
  );
  return JSON.parse(decoder.decode(plaintextBuffer));
}

export async function decryptMediaBytes(
  recipientPrivateKey,
  ephemeralPublicKeyJwk,
  encryptedBytes,
  ivBase64,
) {
  const ephemeralPub = await importPublicKey(ephemeralPublicKeyJwk);
  const aesKey = await deriveMessageKey(recipientPrivateKey, ephemeralPub);
  const data = encryptedBytes instanceof Uint8Array ? encryptedBytes : new Uint8Array(encryptedBytes);
  const plaintext = await subtle().decrypt(
    { name: "AES-GCM", iv: base64ToBytes(ivBase64) },
    aesKey,
    data,
  );
  return new Uint8Array(plaintext);
}
