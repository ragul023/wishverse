export interface EncryptedWishResult {
  ciphertext: string;
  iv: string;
  ephemeralPublicKey: string;
  encryptedPhoto?: Uint8Array<ArrayBuffer>;
  photoIv?: string;
  encryptedVoice?: Uint8Array<ArrayBuffer>;
  voiceIv?: string;
}

export function encryptWish(
  recipientPublicKeyJwk: string,
  payload: Record<string, unknown>,
  media?: { photoBytes?: Uint8Array; voiceBytes?: Uint8Array },
): Promise<EncryptedWishResult>;

export function decryptWish(
  recipientPrivateKey: CryptoKey,
  ephemeralPublicKeyJwk: string,
  ciphertextBase64: string,
  ivBase64: string,
): Promise<{
  message?: string;
  category?: "memory" | "compliment" | "first impression" | "New Year wish";
  card?: import("../api/types").Artwork;
}>;

export function decryptMediaBytes(
  recipientPrivateKey: CryptoKey,
  ephemeralPublicKeyJwk: string,
  encryptedBytes: ArrayBuffer | Uint8Array,
  ivBase64: string,
): Promise<Uint8Array<ArrayBuffer>>;
