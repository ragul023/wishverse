import test from "node:test";
import assert from "node:assert/strict";
import {
  generateKeyPair,
  exportPublicKey,
  wrapPrivateKey,
  unwrapPrivateKey,
} from "../../src/crypto/keys.js";
import { generateRecoveryKey, wrapWithRecoveryKey, unwrapWithRecoveryKey } from "../../src/crypto/recovery.js";
import { encryptWish, decryptWish, decryptMediaBytes } from "../../src/crypto/seal.js";

test("E2EE wish encryption round trip succeeds with correct private key", async () => {
  const recipient = await generateKeyPair();
  const publicKey = await exportPublicKey(recipient.publicKey);
  const payload = {
    message: "Happy New Year 2027, my friend!",
    category: "New Year wish",
    card: {
      theme: "Midnight",
      avatar: "Lotus",
      strokes: [{ colour: "#ffb238", width: 4, points: "10,10 20,20" }],
      riddle: "Where did we meet?",
      answer: "Marina",
    },
  };
  const photoBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
  const voiceBytes = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 9, 8, 7, 6]);

  const sealed = await encryptWish(publicKey, payload, { photoBytes, voiceBytes });

  // Ciphertext must not contain plaintext message
  const rawDecoded = Buffer.from(sealed.ciphertext, "base64").toString("utf8");
  assert.equal(rawDecoded.includes("Happy New Year 2027"), false);

  const decrypted = await decryptWish(
    recipient.privateKey,
    sealed.ephemeralPublicKey,
    sealed.ciphertext,
    sealed.iv,
  );
  assert.deepEqual(decrypted, payload);

  const decryptedPhoto = await decryptMediaBytes(
    recipient.privateKey,
    sealed.ephemeralPublicKey,
    sealed.encryptedPhoto,
    sealed.photoIv,
  );
  assert.deepEqual(decryptedPhoto, photoBytes);

  const decryptedVoice = await decryptMediaBytes(
    recipient.privateKey,
    sealed.ephemeralPublicKey,
    sealed.encryptedVoice,
    sealed.voiceIv,
  );
  assert.deepEqual(decryptedVoice, voiceBytes);
});

test("E2EE decryption fails with wrong private key", async () => {
  const recipient = await generateKeyPair();
  const attacker = await generateKeyPair();
  const publicKey = await exportPublicKey(recipient.publicKey);

  const sealed = await encryptWish(publicKey, { message: "Secret wish" });

  await assert.rejects(async () => {
    await decryptWish(
      attacker.privateKey,
      sealed.ephemeralPublicKey,
      sealed.ciphertext,
      sealed.iv,
    );
  });
});

test("Private key wrap/unwrap works with password and fails with wrong password", async () => {
  const pair = await generateKeyPair();
  const wrapped = await wrapPrivateKey(pair.privateKey, "correct-horse-battery");
  const unwrapped = await unwrapPrivateKey(
    wrapped.wrappedPrivateKey,
    wrapped.keySalt,
    wrapped.keyIv,
    "correct-horse-battery",
  );
  assert.ok(unwrapped);

  await assert.rejects(async () => {
    await unwrapPrivateKey(
      wrapped.wrappedPrivateKey,
      wrapped.keySalt,
      wrapped.keyIv,
      "wrong-password-attempt",
    );
  });
});

test("Recovery key can unwrap the same private key", async () => {
  const pair = await generateKeyPair();
  const publicKey = await exportPublicKey(pair.publicKey);
  const recoveryKey = generateRecoveryKey();
  const recoveryWrapped = await wrapWithRecoveryKey(pair.privateKey, recoveryKey);

  const sealed = await encryptWish(publicKey, { message: "Recoverable wish" });
  const recoveredKey = await unwrapWithRecoveryKey(recoveryWrapped, recoveryKey);
  const decrypted = await decryptWish(
    recoveredKey,
    sealed.ephemeralPublicKey,
    sealed.ciphertext,
    sealed.iv,
  );
  assert.equal(decrypted.message, "Recoverable wish");
});
