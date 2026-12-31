export const PBKDF2_ITERATIONS = 600_000;

const subtle = () => globalThis.crypto.subtle;
const encoder = new TextEncoder();

export function bytesToBase64(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  for (let i = 0; i < arr.length; i += 0x8000) {
    binary += String.fromCharCode(...arr.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function base64ToBytes(base64) {
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export async function generateKeyPair() {
  return subtle().generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveKey", "deriveBits"],
  );
}

export async function exportPublicKey(publicKey) {
  const jwk = await subtle().exportKey("jwk", publicKey);
  return JSON.stringify(jwk);
}

export async function importPublicKey(jwkString) {
  const jwk = typeof jwkString === "string" ? JSON.parse(jwkString) : jwkString;
  return subtle().importKey(
    "jwk",
    jwk,
    { name: "ECDH", namedCurve: "P-256" },
    true,
    [],
  );
}

export async function deriveWrapKey(password, saltBytes, iterations = PBKDF2_ITERATIONS) {
  const baseKey = await subtle().importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return subtle().deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["wrapKey", "unwrapKey"],
  );
}

export async function wrapPrivateKey(privateKey, password) {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const wrapKey = await deriveWrapKey(password, salt);
  const wrapped = await subtle().wrapKey("jwk", privateKey, wrapKey, {
    name: "AES-GCM",
    iv,
  });
  return {
    wrappedPrivateKey: bytesToBase64(new Uint8Array(wrapped)),
    keySalt: bytesToBase64(salt),
    keyIv: bytesToBase64(iv),
  };
}

export async function unwrapPrivateKey(wrappedPrivateKey, keySalt, keyIv, password) {
  const salt = base64ToBytes(keySalt);
  const iv = base64ToBytes(keyIv);
  const wrapped = base64ToBytes(wrappedPrivateKey);
  const wrapKey = await deriveWrapKey(password, salt);
  return subtle().unwrapKey(
    "jwk",
    wrapped,
    wrapKey,
    { name: "AES-GCM", iv },
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveKey", "deriveBits"],
  );
}

// Keep the unlocked private key strictly in memory (never localStorage or sessionStorage).
let activePrivateKey = null;

export function setActivePrivateKey(key) {
  activePrivateKey = key;
}

export function getActivePrivateKey() {
  return activePrivateKey;
}

export function clearActivePrivateKey() {
  activePrivateKey = null;
}
