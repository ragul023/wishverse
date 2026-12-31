import { z } from "zod";

export const MAX_CIPHERTEXT_BYTES = 500 * 1024; // 500 KB
export const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MB

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,24}$/, "Use 3–24 letters, numbers or underscores.");

export const base64Schema = z
  .string()
  .min(1)
  .regex(/^[A-Za-z0-9+/=_-]+$/, "Invalid base64 encoding");

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(60),
  username: usernameSchema,
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(8).max(200),
  publicKey: z.string().min(20).max(2000),
  wrappedPrivateKey: z.string().min(20).max(4000),
  keySalt: z.string().min(16).max(64),
  keyIv: z.string().min(12).max(32),
  recoveryWrappedKey: z.string().min(20).max(4000).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(1).max(200),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8).max(200),
  wrappedPrivateKey: z.string().min(20).max(4000),
  keySalt: z.string().min(16).max(64),
  keyIv: z.string().min(12).max(32),
});

export const settingsSchema = z.object({
  isPrivate: z.boolean().optional(),
  blockedSenders: z.array(z.string().trim().min(1).max(80)).max(200).optional(),
});

export const colours = ["amber", "rose", "jade", "violet"];
export const shapes = ["round", "sky", "diamond"];
export const floats = [
  "Lantern",
  "Bottle",
  "Paper boat",
  "Lotus",
  "Butterfly",
  "Gift",
  "Star",
  "Balloon",
  "Drawing",
];
export const seals = ["Ruby", "Gold", "Jade"];

export const encryptedWishSchema = z.object({
  senderName: z.string().trim().min(1).max(80),
  clue: z.string().trim().max(240).optional(),
  colour: z.enum(colours),
  shape: z.enum(shapes),
  floatType: z.enum(floats).optional(),
  seal: z.enum(seals).optional(),
  ciphertext: base64Schema.max(Math.ceil((MAX_CIPHERTEXT_BYTES * 4) / 3) + 16),
  iv: base64Schema.max(32),
  ephemeralPublicKey: z.string().min(20).max(2000),
  photoIv: base64Schema.max(32).optional(),
  voiceIv: base64Schema.max(32).optional(),
  seconds: z.coerce.number().positive().max(60).optional(),
});

export const identifySchema = z.object({
  guess: z.string().trim().max(80).optional(),
});

export const updateWishSchema = z.object({
  favourite: z.boolean().optional(),
  hidden: z.boolean().optional(),
  reaction: z.string().max(32).optional(),
  reply: z.string().max(1000).optional(),
});

export const reportSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
  attachedPlaintext: z.string().max(20000).nullable().optional(),
});

export const adminLoginSchema = z.object({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(200),
  totp: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit code"),
});

export const adminReportStatusSchema = z.object({
  status: z.enum(["open", "resolved", "dismissed"]),
});

export const uuidSchema = z.string().uuid();
