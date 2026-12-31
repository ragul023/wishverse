import { createHttp } from "./http";
import { isAxiosError } from "axios";
import { createMock } from "./mock";
import { wishInput, type WishApi } from "./types";

export function guardedApi(source: WishApi): WishApi {
  // Fail closed until this session has loaded its own inbox metadata.
  let unlock = Infinity;
  let generation = 0;
  function reset() {
    generation++;
    unlock = Infinity;
  }
  async function afterReveal<T>(request: () => Promise<T>) {
    if (!(Date.now() >= unlock)) throw Error("Wishes are still sealed");
    return request();
  }
  return {
    ...source,
    login(input) {
      reset();
      return source.login(input);
    },
    register(input) {
      reset();
      return source.register(input);
    },
    logout() {
      reset();
      return source.logout();
    },
    async send(username, input) {
      return source.send(username, wishInput.parse(input));
    },
    async inbox() {
      const start = generation;
      const summary = await source.inbox();
      if (start === generation) unlock = Date.parse(summary.revealAt);
      return summary;
    },
    open: (id) => afterReveal(() => source.open(id)),
    identify: (id, guess) => afterReveal(() => source.identify(id, guess)),
    update: (id, data) => afterReveal(() => source.update(id, data)),
    favourites: () => afterReveal(() => source.favourites()),
    remove: (id) => afterReveal(() => source.remove(id)),
    report: (id, reason) => afterReveal(() => source.report(id, reason)),
  };
}
const env = import.meta.env;
export const mockMode = env.DEV && env.VITE_USE_MOCK !== "false";
export function statusOf(error: unknown) {
  if (error instanceof Response) return error.status;
  if (isAxiosError(error)) return error.response?.status;
}
export const api = guardedApi(
  !mockMode
    ? createHttp(env.VITE_API_URL || "/api")
    : createMock(env.VITE_REVEAL_AT || "2027-01-01T00:00:00+05:30"),
);
export * from "./types";
