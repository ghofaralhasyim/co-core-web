import { useAuthStore } from "~/stores/auth"; // adjust to your path

type AuthMode = "signature" | "jwt" | "";

export function GenerateHeader(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  // SSR + client readable
  const tokenCookie = useCookie<string | null>("auth_token");
  let token = tokenCookie.value ?? "";

  if (import.meta.client) {
    const authStore = useAuthStore();
    token = authStore.token || token;
  }

  if (token) headers["Authorization"] = `Bearer ${token}`;

  return headers;
}