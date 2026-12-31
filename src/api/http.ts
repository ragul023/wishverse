import axios from "axios";
import type { KeyBundle, OpenWish, Owner, Profile, WishApi } from "./types";
import {
  clearActivePrivateKey,
  exportPublicKey,
  generateKeyPair,
  getActivePrivateKey,
  setActivePrivateKey,
  unwrapPrivateKey,
  wrapPrivateKey,
} from "../crypto/keys.js";
import { generateRecoveryKey, wrapWithRecoveryKey } from "../crypto/recovery.js";
import { decryptMediaBytes, decryptWish, encryptWish } from "../crypto/seal.js";

interface EncryptedMediaItem {
  id: string;
  kind: "photo" | "voice";
  iv: string;
  size: number;
  mimeType: string;
  seconds?: number;
  url: string;
}

interface EncryptedWishEnvelope {
  id: string;
  colour: OpenWish["colour"];
  shape: OpenWish["shape"];
  float?: NonNullable<OpenWish["card"]>["float"];
  seal?: NonNullable<OpenWish["card"]>["seal"];
  ciphertext: string;
  iv: string;
  ephemeralPublicKey: string;
  hasClue: boolean;
  clue?: string;
  identified: boolean;
  attempts?: number;
  name?: string;
  favourite: boolean;
  hidden: boolean;
  reaction?: string;
  reply?: string;
  media?: EncryptedMediaItem[];
}

export function createHttp(baseURL: string): WishApi {
  const client = axios.create({ baseURL, withCredentials: true, timeout: 20000 });
  async function call<T>(method: string, url: string, data?: unknown): Promise<T> {
    return (await client.request<T>({ method, url, data })).data;
  }
  const page = (username: string) => `/profiles/${encodeURIComponent(username)}`;
  const wish = (id: string) => `/wishes/${encodeURIComponent(id)}`;

  async function hydrateEnvelope(envelope: EncryptedWishEnvelope): Promise<OpenWish> {
    const privateKey = getActivePrivateKey();
    if (!privateKey) {
      throw new Error("Encryption key is locked. Please log in again.");
    }
    const payload = await decryptWish(
      privateKey,
      envelope.ephemeralPublicKey,
      envelope.ciphertext,
      envelope.iv,
    );

    let photoUrl: string | undefined;
    let voiceUrl: string | undefined;
    for (const item of envelope.media ?? []) {
      const response = await client.get<ArrayBuffer>(item.url, { responseType: "arraybuffer" });
      const decrypted = await decryptMediaBytes(
        privateKey,
        envelope.ephemeralPublicKey,
        new Uint8Array(response.data),
        item.iv,
      );
      const blob = new Blob([decrypted], { type: item.mimeType || "application/octet-stream" });
      const objectUrl = URL.createObjectURL(blob);
      if (item.kind === "photo") photoUrl = objectUrl;
      if (item.kind === "voice") voiceUrl = objectUrl;
    }

    return {
      id: envelope.id,
      colour: envelope.colour,
      shape: envelope.shape,
      message: payload.message ?? "",
      category: payload.category ?? "New Year wish",
      card: payload.card,
      clue: envelope.clue,
      attempts: envelope.attempts,
      name: envelope.name,
      photoUrl,
      voiceUrl,
      favourite: envelope.favourite,
      hidden: envelope.hidden,
      reaction: envelope.reaction,
      reply: envelope.reply,
    };
  }

  return {
    async register(data) {
      const pair = await generateKeyPair();
      const publicKey = await exportPublicKey(pair.publicKey);
      const wrapped = await wrapPrivateKey(pair.privateKey, data.password);
      const recoveryKey = generateRecoveryKey();
      const recoveryWrappedKey = await wrapWithRecoveryKey(pair.privateKey, recoveryKey);

      const owner = await call<Owner & { keyBundle?: KeyBundle }>("POST", "/register", {
        ...data,
        publicKey,
        wrappedPrivateKey: wrapped.wrappedPrivateKey,
        keySalt: wrapped.keySalt,
        keyIv: wrapped.keyIv,
        recoveryWrappedKey,
      });
      setActivePrivateKey(pair.privateKey);
      return { name: owner.name, username: owner.username, recoveryKey };
    },
    async login(data) {
      const owner = await call<Owner & { keyBundle?: KeyBundle }>("POST", "/login", data);
      if (owner.keyBundle) {
        const privateKey = await unwrapPrivateKey(
          owner.keyBundle.wrappedPrivateKey,
          owner.keyBundle.keySalt,
          owner.keyBundle.keyIv,
          data.password,
        );
        setActivePrivateKey(privateKey);
      }
      return { name: owner.name, username: owner.username };
    },
    async logout() {
      clearActivePrivateKey();
      await call("POST", "/logout");
    },
    session: () => call("GET", "/session"),
    profile: (username) => call("GET", page(username)),
    async send(username, { photo, voice, card, name, message, category, colour, shape, clue }) {
      const profile = await call<Profile>("GET", page(username));
      if (!profile.publicKey) {
        throw new Error("Recipient encryption key is unavailable.");
      }
      const photoBytes = photo ? new Uint8Array(await photo.arrayBuffer()) : undefined;
      const voiceBytes = voice ? new Uint8Array(await voice.file.arrayBuffer()) : undefined;

      const sealed = await encryptWish(
        profile.publicKey,
        { message, category, card },
        { photoBytes, voiceBytes },
      );

      const form = new FormData();
      form.append("senderName", name);
      form.append("colour", colour);
      form.append("shape", shape);
      if (clue) form.append("clue", clue);
      if (card?.float) form.append("floatType", card.float);
      if (card?.seal) form.append("seal", card.seal);
      form.append("ciphertext", sealed.ciphertext);
      form.append("iv", sealed.iv);
      form.append("ephemeralPublicKey", sealed.ephemeralPublicKey);

      if (sealed.encryptedPhoto && sealed.photoIv && photo) {
        form.append(
          "photo",
          new Blob([sealed.encryptedPhoto], { type: "application/octet-stream" }),
          "photo.enc",
        );
        form.append("photoIv", sealed.photoIv);
      }
      if (sealed.encryptedVoice && sealed.voiceIv && voice) {
        form.append(
          "voice",
          new Blob([sealed.encryptedVoice], { type: "application/octet-stream" }),
          "voice.enc",
        );
        form.append("voiceIv", sealed.voiceIv);
        form.append("seconds", String(voice.seconds));
      }

      return call("POST", page(username) + "/wishes", form);
    },
    inbox: () => call("GET", "/inbox"),
    async open(id) {
      const envelope = await call<EncryptedWishEnvelope>("POST", wish(id) + "/open");
      return hydrateEnvelope(envelope);
    },
    identify: (id, guess) => call("POST", wish(id) + "/identify", { guess }),
    async update(id, data) {
      const envelope = await call<EncryptedWishEnvelope>("PATCH", wish(id), data);
      return hydrateEnvelope(envelope);
    },
    async favourites() {
      const envelopes = await call<EncryptedWishEnvelope[]>("GET", "/favourites");
      return Promise.all(envelopes.map(hydrateEnvelope));
    },
    remove: (id) => call("DELETE", wish(id)),
    report: (id, reason, attachedPlaintext) =>
      call("POST", wish(id) + "/report", {
        reason,
        attachedPlaintext: attachedPlaintext ?? null,
      }),
  };
}
