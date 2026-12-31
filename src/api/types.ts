import { z } from "zod";

export const credentials = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  password: z.string().min(8, "Use at least 8 characters."),
});
export const registration = credentials.extend({
  name: z.string().trim().min(1, "Enter your name.").max(60, "Use up to 60 characters."),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,24}$/, "Use 3–24 letters, numbers or underscores."),
});
export const colours = ["amber", "rose", "jade", "violet"] as const;
export const shapes = ["round", "sky", "diamond"] as const;
export const categories = ["memory", "compliment", "first impression", "New Year wish"] as const;
export const themes = [
  "Midnight",
  "Sunrise",
  "Fireworks",
  "Kolam",
  "Deepam",
  "Lotus",
  "Aurora",
  "Marina",
  "Moonlight",
  "Confetti",
  "Jasmine",
  "Skyline",
  "Sakura",
  "Peacock",
  "Snowfall",
  "Starlight",
  "Kites",
  "Hearts",
  "Disco",
  "Balloons",
] as const;
export const avatars = ["Panda", "Bunny", "Kitten", "Bear"] as const;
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
] as const;
export const brushes = ["Pen", "Neon", "Glitter", "Watercolour", "Rainbow"] as const;
export const stickers = ["Heart", "Star", "Flower", "Sparkles", "Lamp", "Fireworks"] as const;
export const artwork = z.object({
  theme: z.enum(themes),
  float: z.enum(floats).optional(),
  seal: z.enum(["Ruby", "Gold", "Jade"]).optional(),
  mood: z.enum(["Happy", "Shy", "Surprised", "Laughing"]).optional(),
  effect: z.enum(["Still", "Starlight", "Petals"]).optional(),
  soundtrack: z.enum(["Silent", "Flute", "Bells"]).optional(),
  decorations: z
    .array(
      z.object({
        kind: z.enum(stickers),
        x: z.number(),
        y: z.number(),
        size: z.number(),
        rotation: z.number(),
      }),
    )
    .max(16)
    .optional(),
  photos: z
    .array(
      z
        .string()
        .regex(/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/)
        .max(350000),
    )
    .max(3)
    .optional(),
  award: z.string().max(36).optional(),
  riddle: z.string().max(120).optional(),
  answer: z.string().max(80).optional(),
  avatar: z.enum(avatars).nullable(),
  strokes: z
    .array(
      z.object({
        colour: z.string().regex(/^#[0-9a-f]{6}$/i),
        brush: z.enum(brushes).optional(),
        signature: z.boolean().optional(),
        width: z.number().min(1).max(16),
        points: z
          .string()
          .max(50000)
          .regex(/^[0-9, ]+$/),
      }),
    )
    .max(300),
});
export type Artwork = z.infer<typeof artwork>;
export const wishInput = z.object({
  card: artwork.optional(),
  name: z.string().trim().min(1, "Your name is required"),
  message: z
    .string()
    .trim()
    .min(1, "Write a wish before sending.")
    .max(500, "Use up to 500 characters."),
  category: z.enum(categories),
  colour: z.enum(colours),
  shape: z.enum(shapes),
  clue: z.string().trim().optional(),
  photo: z
    .file()
    .mime(["image/jpeg", "image/png"])
    .max(5 * 1024 * 1024)
    .optional(),
  voice: z
    .object({
      file: z.file().refine((f) => f.type.startsWith("audio/")),
      seconds: z.number().positive().max(60),
    })
    .optional(),
});
export type WishInput = z.infer<typeof wishInput>;
export type Registration = z.infer<typeof registration>;
export type Credentials = z.infer<typeof credentials>;
export type Owner = Pick<Registration, "name" | "username">;
export interface Lantern extends Pick<WishInput, "colour" | "shape"> {
  id: string;
}
export interface Profile extends Owner {
  revealAt: string;
  count: number;
  lanterns: Lantern[];
  publicKey?: string;
  isPrivate?: boolean;
}
export type RiverLight = Lantern & {
  float?: Artwork["float"];
  seal?: Artwork["seal"];
  drawing?: Artwork["strokes"];
};
export interface Inbox {
  hidden?: RiverLight[];
  revealAt: string;
  count: number;
  lanterns: RiverLight[];
  unlocked?: boolean;
}
export interface OpenWish extends Lantern, Pick<WishInput, "message" | "clue" | "category"> {
  attempts?: number;
  name?: string;
  card?: Artwork;
  photoUrl?: string;
  voiceUrl?: string;
  favourite: boolean;
  hidden: boolean;
  reaction?: string;
  reply?: string;
}
export type Update = Partial<Pick<OpenWish, "favourite" | "hidden" | "reaction" | "reply">>;
export interface KeyBundle {
  publicKey: string;
  wrappedPrivateKey: string;
  keySalt: string;
  keyIv: string;
  recoveryWrappedKey?: string | null;
}
export interface WishApi {
  register(input: Registration): Promise<Owner & { recoveryKey?: string }>;
  login(input: Credentials): Promise<Owner>;
  logout(): Promise<void>;
  session(): Promise<Owner | null>;
  profile(username: string): Promise<Profile>;
  send(username: string, input: WishInput): Promise<Lantern>;
  inbox(): Promise<Inbox>;
  open(id: string): Promise<OpenWish>;
  identify(id: string, guess?: string): Promise<{ name: string | null }>;
  update(id: string, changes: Update): Promise<OpenWish>;
  favourites(): Promise<OpenWish[]>;
  remove(id: string): Promise<void>;
  report(id: string, reason: string, attachedPlaintext?: string | null): Promise<void>;
}
