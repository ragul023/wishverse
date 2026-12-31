/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_USE_MOCK?: "true" | "false";
  readonly VITE_REVEAL_AT?: string;
  readonly VITE_API_URL?: string;
}
