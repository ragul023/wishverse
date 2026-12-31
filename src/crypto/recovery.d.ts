export function generateRecoveryKey(): string;
export function wrapWithRecoveryKey(privateKey: CryptoKey, recoveryKey: string): Promise<string>;
export function unwrapWithRecoveryKey(
  recoveryWrappedKeyJson: string | { wrapped: string; salt: string; iv: string },
  recoveryKey: string,
): Promise<CryptoKey>;
