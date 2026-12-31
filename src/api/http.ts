import axios from "axios";
import type { WishApi } from "./types";
export function createHttp(baseURL: string): WishApi {
  const client = axios.create({ baseURL, withCredentials: true, timeout: 20000 });
  async function call<T>(method: string, url: string, data?: unknown): Promise<T> {
    return (await client.request<T>({ method, url, data })).data;
  }
  const page = (username: string) => `/profiles/${encodeURIComponent(username)}`;
  const wish = (id: string) => `/wishes/${encodeURIComponent(id)}`;
  return {
    register: (data) => call("POST", "/register", data),
    login: (data) => call("POST", "/login", data),
    logout: () => call("POST", "/logout"),
    session: () => call("GET", "/session"),
    profile: (username) => call("GET", page(username)),
    send(username, { photo, voice, card, ...fields }) {
      const form = new FormData();
      for (const [key, value] of Object.entries(fields))
        if (value !== undefined) form.append(key, value);
      if (card) form.append("card", JSON.stringify(card));
      if (photo) form.append("photo", photo);
      if (voice) {
        form.append("voice", voice.file);
        form.append("seconds", String(voice.seconds));
      }
      return call("POST", page(username) + "/wishes", form);
    },
    inbox: () => call("GET", "/inbox"),
    open: (id) => call("POST", wish(id) + "/open"),
    identify: (id, guess) => call("POST", wish(id) + "/identify", { guess }),
    update: (id, data) => call("PATCH", wish(id), data),
    favourites: () => call("GET", "/favourites"),
    remove: (id) => call("DELETE", wish(id)),
    report: (id, reason) => call("POST", wish(id) + "/report", { reason }),
  };
}
