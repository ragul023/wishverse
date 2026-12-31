export const PBKDF2_ITERATIONS: number;

export function bytesToBase64(bytes: ArrayBuffer | Uint8Array): string;
export function base64ToBytes(base64: string): Uint8Array;
export function generateKeyPair(): Promise<CryptoKeyPair>;
export function exportPublicKey(publicKey: CryptoKey): Promise<string>;
export function importPublicKey(jwkString: string | JsonWebKey): Promise<CryptoKey>;
export function deriveWrapKey(
  password: string,
  saltBytes: BufferSource,
  iterations?: number,
): Promise<CryptoKey>;
export function wrapPrivateKey(
  privateKey: CryptoKey,
  password: string,
): Promise<{
  wrappedPrivateKey: string;
  keySalt: string;
  keyIv: string;
}>;
export function unwrapPrivateKey(
  wrappedPrivateKey: string,
  keySalt: string,
  keyIv: string,
  password: string,
): Promise<CryptoKey>;
export function setActivePrivateKey(key: CryptoKey | null): void;
export function getActivePrivateKey(): CryptoKey | null;
export function clearActivePrivateKey(): void;
