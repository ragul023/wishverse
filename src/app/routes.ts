import type { RouteObject } from "react-router";
import Shell, { Loading, RouteError } from "./Shell";
import { sessionLoader, ownerLoader, authAction, logoutAction, profileLoader } from "./loaders";
import Home from "../pages/Home";
import Auth from "../pages/Auth";

export const routes: RouteObject[] = [
  {
    path: "admin/login",
    lazy: async () => ({ Component: (await import("../pages/AdminLogin")).default }),
  },
  {
    path: "admin",
    lazy: async () => ({ Component: (await import("../pages/AdminDashboard")).default }),
  },
  {
    Component: Shell,
    ErrorBoundary: RouteError,
    HydrateFallback: Loading,
    loader: sessionLoader,
    children: [
      { index: true, Component: Home },
      {
        path: "cards",
        lazy: async () => ({ Component: (await import("../pages/CardStudio")).default }),
      },
      { path: "register", Component: Auth, action: authAction },
      { path: "login", Component: Auth, action: authAction },
      {
        path: "logout",
        action: logoutAction,
        loader: () => {
          throw new Response(null, { status: 404 });
        },
      },
      {
        id: "profile",
        path: ":handle",
        loader: profileLoader,
        lazy: async () => ({ Component: (await import("../pages/ProfilePage")).default }),
      },
      {
        path: ":handle/write",
        loader: profileLoader,
        lazy: async () => ({ Component: (await import("../pages/WritePage")).default }),
      },
      {
        path: "*",
        loader: () => {
          throw new Response(null, { status: 404 });
        },
      },
    ],
  },
  {
    Component: Shell,
    ErrorBoundary: RouteError,
    HydrateFallback: Loading,
    loader: ownerLoader,
    shouldRevalidate: () => true,
    children: [
      {
        path: "inbox",
        lazy: async () => ({ Component: (await import("../pages/InboxPage")).default }),
      },
      {
        path: "jar",
        lazy: async () => ({ Component: (await import("../pages/AccountPage")).default }),
      },
    ],
  },
];
