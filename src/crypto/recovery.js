import { bytesToBase64, base64ToBytes, deriveWrapKey } from "./keys.js";

const subtle = () => globalThis.crypto.subtle;

export function generateRecoveryKey() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(24));
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  return hex.match(/.{1,4}/g).join("-");
}

function normalizeRecoveryKey(recoveryKey) {
  return String(recoveryKey).replace(/[^a-fA-F0-9]/g, "").toUpperCase();
}

export async function wrapWithRecoveryKey(privateKey, recoveryKey) {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const wrapKey = await deriveWrapKey(normalizeRecoveryKey(recoveryKey), salt);
  const wrapped = await subtle().wrapKey("jwk", privateKey, wrapKey, {
    name: "AES-GCM",
    iv,
  });
  return JSON.stringify({
    wrapped: bytesToBase64(new Uint8Array(wrapped)),
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
  });
}

export async function unwrapWithRecoveryKey(recoveryWrappedKeyJson, recoveryKey) {
  const payload =
    typeof recoveryWrappedKeyJson === "string"
      ? JSON.parse(recoveryWrappedKeyJson)
      : recoveryWrappedKeyJson;
  const wrapKey = await deriveWrapKey(
    normalizeRecoveryKey(recoveryKey),
    base64ToBytes(payload.salt),
  );
  return subtle().unwrapKey(
    "jwk",
    base64ToBytes(payload.wrapped),
    wrapKey,
    { name: "AES-GCM", iv: base64ToBytes(payload.iv) },
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveKey", "deriveBits"],
  );
}
