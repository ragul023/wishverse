import {
  registration,
  credentials,
  shapes,
  colours,
  wishInput,
  type Profile,
  type Lantern,
  type WishApi,
  type WishInput,
  type Owner,
  type Update,
  type OpenWish,
} from "./types";

type RecordEntry = WishInput &
  Update & {
    id: string;
    identified: boolean;
    attempts?: number;
    report?: string;
    photoUrl?: string;
    voiceUrl?: string;
  };
type Account = {
  owner: Owner;
  email: string;
  matches: (password: string) => boolean;
  wishes: RecordEntry[];
};
const sealed = ({ id, colour, shape }: RecordEntry) => ({ id, colour, shape });
function revealed(entry: RecordEntry): OpenWish {
  const {
    name,
    message,
    category,
    clue,
    reply,
    reaction,
    favourite = false,
    hidden = false,
    photoUrl,
    voiceUrl,
  } = entry;
  return {
    ...sealed(entry),
    attempts: entry.attempts,
    card:
      clue && !entry.identified && entry.card
        ? { ...entry.card, strokes: entry.card.strokes.filter((s) => !s.signature) }
        : entry.card,
    message,
    category,
    clue,
    reply,
    reaction,
    favourite,
    hidden,
    photoUrl,
    voiceUrl,
    ...(!clue || entry.identified ? { name } : {}),
  };
}
export function createMock(revealAt: string): WishApi {
  const accounts = new Map<string, Account>();
  const sample = "nila_2027";
  const sampleLights: Lantern[] = Array.from({ length: 14 }, (_, i) => ({
    id: `sample-${i}`,
    colour: colours[i % 4],
    shape: shapes[(i + 1) % 3],
  }));
  accounts.set(sample, {
    owner: { name: "Nila", username: sample },
    email: "",
    matches: () => false,
    wishes: [],
  });
  const demo: Account = {
    owner: { name: "Meera", username: "meera_demo" },
    email: "reveal@example.test",
    matches: (value) => value === "wish-demo",
    wishes: [],
  };
  const examples = [
    [
      "Kavi",
      "Remember the night we missed the last bus and walked home in the rain? I still laugh when I hear that song. Here’s to more unplanned adventures in 2027!",
      "I always stole the window seat.",
    ],
    [
      "Ananya",
      "May your little balcony garden bloom, your filter coffee stay hot and your mornings be slow. Happy New Year!",
    ],
    ["Arun", "You make even the quietest person in the room feel welcome. Never lose that."],
    [
      "Divya",
      "On the first day of college you shared your lunch with me. I knew right then we’d be friends.",
      "My mum still asks about your lemon rice.",
    ],
    [
      "Vikram",
      "Let’s watch the first sunrise of the year at Marina Beach again. This time I’ll bring the coffee.",
    ],
  ];
  examples.forEach(([name, message, clue], i) =>
    demo.wishes.push({
      id: `demo-${i}`,
      favourite: i === 1 || i === 2,
      card: {
        avatar: i === 1 ? "Bunny" : "Panda",
        theme: (["Midnight", "Sunrise", "Deepam", "Kites", "Marina"] as const)[i],
        float: (["Lantern", "Lotus", "Bottle", "Gift", "Paper boat"] as const)[i],
        strokes: [],
        ...(i === 0
          ? {
              riddle: "Which seat was mine?",
              answer: "Window",
              award: "Best travel buddy",
              soundtrack: "Bells" as const,
            }
          : {}),
      },
      name,
      message,
      clue,
      identified: false,
      category: (
        ["memory", "New Year wish", "compliment", "first impression", "New Year wish"] as const
      )[i],
      shape: shapes[i % 3],
      colour: colours[i % 4],
    }),
  );
  accounts.set(demo.owner.username, demo);
  const deadline = (a: Account) => (a === demo ? "2020-01-01T00:00:00Z" : revealAt);
  let current: Account | null = null;
  function account() {
    if (!current) throw Error("Please sign in");
    return current;
  }
  function find(username: string) {
    const a = accounts.get(username.toLowerCase());
    if (!a) throw new Response(null, { status: 404 });
    return a;
  }
  function get(id: string) {
    const w = account().wishes.find((w) => w.id === id);
    if (!w) throw Error("Wish not found");
    return w;
  }
  const summary = (a: Account) => ({
    count: a.wishes.length,
    revealAt: deadline(a),
    lanterns: a.wishes.filter((w) => !w.hidden).map(sealed),
  });
  function denied(a: Account, sender?: string) {
    try {
      const prefs = JSON.parse(localStorage.getItem("world:" + a.owner.username) ?? "{}");
      return (
        !!prefs.private ||
        (!!sender &&
          !!prefs.blocked
            ?.toLowerCase()
            .split(",")
            .map((s: string) => s.trim())
            .includes(sender.trim().toLowerCase()))
      );
    } catch {
      return false;
    }
  }
  function publicPage(a: Account): Profile {
    const { lanterns } = summary(a);
    const lights = a.owner.username === sample ? [...sampleLights, ...lanterns] : lanterns;
    return { ...a.owner, revealAt: deadline(a), count: lights.length, lanterns: lights.slice(-30) };
  }
  function deliver(a: Account, input: WishInput) {
    const entry = {
      ...input,
      id: crypto.randomUUID(),
      identified: false,
      photoUrl: input.photo && URL.createObjectURL(input.photo),
      voiceUrl: input.voice && URL.createObjectURL(input.voice.file),
    };
    a.wishes.push(entry);
    return sealed(entry);
  }
  // Open mock pages can answer link previews in another tab without persisting accounts.
  const channel =
    typeof window !== "undefined" && typeof BroadcastChannel !== "undefined"
      ? new BroadcastChannel("wishverse:public")
      : null;
  // Only route submissions to the tab that served the profile, never the public channel.
  const delivery = channel
    ? new BroadcastChannel(`wishverse:delivery:${crypto.randomUUID()}`)
    : null;
  const targets = new Map<string, string>();
  delivery?.addEventListener("message", ({ data }) => {
    const recipient = accounts.get(data?.username);
    if (!recipient || !data.request) return;
    const input = wishInput.safeParse(data.wish);
    delivery.postMessage({
      response: data.request,
      lantern:
        input.success && !denied(recipient, input.data.name)
          ? deliver(recipient, input.data)
          : null,
    });
  });
  channel?.addEventListener("message", ({ data }) => {
    if (data?.request && accounts.has(data.username) && !denied(find(data.username))) {
      channel.postMessage({
        response: data.request,
        page: publicPage(find(data.username)),
        target: delivery?.name,
      });
    }
  });
  function otherTab(username: string): Promise<Profile> {
    if (!channel) throw new Response(null, { status: 404 });
    const request = crypto.randomUUID();
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        channel.removeEventListener("message", receive);
        reject(new Response(null, { status: 404 }));
      }, 1000);
      const receive = ({ data }: MessageEvent) => {
        if (data?.response !== request || data.page?.username !== username) return;
        channel.removeEventListener("message", receive);
        window.clearTimeout(timer);
        targets.set(username, data.target);
        resolve(data.page);
      };
      channel.addEventListener("message", receive);
      channel.postMessage({ request, username });
    });
  }
  async function sendToTab(username: string, wish: WishInput): Promise<Lantern> {
    const target = targets.get(username);
    if (!target) throw new Response(null, { status: 404 });
    const thread = new BroadcastChannel(target);
    const request = crypto.randomUUID();
    try {
      return await new Promise<Lantern>((resolve, reject) => {
        const timer = window.setTimeout(() => reject(new Response(null, { status: 504 })), 5000);
        thread.onmessage = ({ data }) => {
          if (data?.response !== request) return;
          window.clearTimeout(timer);
          if (data.lantern) resolve(data.lantern);
          else reject(new Response(null, { status: 422 }));
        };
        thread.postMessage({ request, username, wish });
      });
    } finally {
      thread.close();
    }
  }
  return {
    async register(input) {
      const { name, username, email, password } = registration.parse(input);
      if (accounts.has(username) || [...accounts.values()].some((a) => a.email === email))
        throw new Response(null, { status: 409 });
      current = {
        owner: { name, username },
        email,
        matches: (value) => value === password,
        wishes: [],
      };
      accounts.set(username, current);
      return { ...current.owner };
    },
    async login(input) {
      const { email, password } = credentials.parse(input);
      const a = [...accounts.values()].find((a) => a.email === email && a.matches(password));
      if (!a) throw new Response(null, { status: 401 });
      current = a;
      return { ...a.owner };
    },
    async logout() {
      current = null;
    },
    async session() {
      return current ? { ...current.owner } : null;
    },
    async profile(username) {
      const a = accounts.get(username.toLowerCase());
      if (a && a !== current && denied(a)) throw new Response(null, { status: 404 });
      return a ? publicPage(a) : otherTab(username.toLowerCase());
    },
    async send(username, input) {
      const key = username.toLowerCase();
      const a = accounts.get(key);
      if (a && denied(a, input.name)) throw new Response(null, { status: 403 });
      return a ? deliver(a, input) : sendToTab(key, input);
    },
    async inbox() {
      const a = account();
      const data = summary(a);
      const unlocked = Date.now() >= Date.parse(data.revealAt);
      const light = (w: RecordEntry) => {
        if (!unlocked || !w.card) return sealed(w);
        const strokes = w.card.strokes.filter((s) => !s.signature);
        const float = w.card.float ?? (strokes.length ? "Drawing" : "Lantern");
        return {
          ...sealed(w),
          float,
          seal: w.card.seal,
          drawing: float === "Drawing" ? strokes : undefined,
        };
      };
      return {
        ...data,
        count: data.lanterns.length,
        lanterns: a.wishes.filter((w) => !w.hidden).map(light),
        hidden: a.wishes.filter((w) => w.hidden).map(light),
      };
    },
    async open(id) {
      return revealed(get(id));
    },
    async identify(id, guess) {
      const w = get(id);
      if (guess !== undefined) {
        if ((w.attempts ?? 0) >= 3) return { name: null };
        w.attempts = (w.attempts ?? 0) + 1;
      }
      if (guess !== undefined && guess.trim().toLowerCase() !== w.name.toLowerCase())
        return { name: null };
      w.identified = true;
      return { name: w.name };
    },
    async update(id, changes) {
      return revealed(Object.assign(get(id), changes));
    },
    async favourites() {
      return account()
        .wishes.filter((w) => w.favourite && !w.hidden)
        .map(revealed);
    },
    async remove(id) {
      const w = get(id);
      for (const url of [w.photoUrl, w.voiceUrl]) if (url) URL.revokeObjectURL(url);
      const list = account().wishes;
      list.splice(list.indexOf(w), 1);
    },
    async report(id, reason) {
      get(id).report = reason;
    },
  };
}
