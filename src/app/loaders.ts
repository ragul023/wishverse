import { redirect, replace, type LoaderFunctionArgs, type ActionFunctionArgs } from "react-router";
import { api, credentials, registration, statusOf } from "../api";

export function returnPath(params: URLSearchParams) {
  const next = params.get("next");
  return next === "/inbox" || next === "/jar" ? next : null;
}
export function pagePath(username: string) {
  return `/@${encodeURIComponent(username)}`;
}

export async function sessionLoader() {
  try {
    return await api.session();
  } catch (error) {
    if (statusOf(error) === 401) return null;
    throw error;
  }
}
export async function ownerLoader({ request }: LoaderFunctionArgs) {
  const owner = await sessionLoader();
  if (!owner) {
    const next = new URL(request.url).pathname.toLowerCase().startsWith("/jar") ? "/jar" : "/inbox";
    throw replace(`/login?next=${next}`);
  }
  return owner;
}
export async function authAction({ request }: ActionFunctionArgs) {
  const url = new URL(request.url);
  const signup = url.pathname.toLowerCase().startsWith("/register");
  const data = Object.fromEntries(await request.formData());
  try {
    const owner = signup
      ? await api.register(registration.parse(data))
      : await api.login(credentials.parse(data));
    return replace(returnPath(url.searchParams) ?? pagePath(owner.username));
  } catch (error) {
    const status = statusOf(error);
    if (status === 409) return "That username or email is already in use. Try another or log in.";
    if (status === 401) return "The email or password is incorrect. Please try again.";
    if (status === 422 || status === 400) return "Check your details and try again.";
    if (status === 429) return "Too many attempts. Please wait a moment and try again.";
    return "We couldn’t connect to WishVerse. Please try again.";
  }
}
export async function logoutAction() {
  try {
    await api.logout();
  } catch (error) {
    if (statusOf(error) !== 401) return "Couldn’t log out. Please try again.";
  }
  return redirect("/");
}
export async function profileLoader({ params }: LoaderFunctionArgs) {
  const handle = params.handle ?? "";
  const parsed = registration.shape.username.safeParse(handle.slice(1));
  if (!handle.startsWith("@") || !parsed.success) throw new Response(null, { status: 404 });
  try {
    return await api.profile(parsed.data);
  } catch (error) {
    if (statusOf(error) === 404) throw new Response(null, { status: 404 });
    throw error;
  }
}
