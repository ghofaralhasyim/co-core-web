import { defineStore } from "pinia";
import { jwtDecode } from 'jwt-decode';

interface JwtPayload {
  exp: number;
  name: string;
  email: string;
  user_id: string;
  gender: "male" | "female"
}

type AuthState = {
  token: string | null;
  jwtPayload: JwtPayload | null;
  isTokenExpired: boolean;
  intervalId: number | null;
};

export const useAuthStore = defineStore("auth", {
  state: (): AuthState => ({
    token: null,
    jwtPayload: null,
    isTokenExpired: false,
    intervalId: null as number | null,
  }),

  getters: {
    isLoggedIn: (s) => Boolean(s.token),
    authHeader: (s) => (s.token ? { Authorization: `Bearer ${s.token}` } : {}),
  },

  actions: {
    setToken(token: string) {
      this.token = token;
      const decoded = jwtDecode<JwtPayload>(token);
      this.jwtPayload = decoded

      const cookie = useCookie("auth_token", {
        sameSite: "lax",
        //  secure: !import.meta.dev,
      });
      cookie.value = token;
    },
    clear() {
      this.token = null;
      const cookie = useCookie("auth_token");
      cookie.value = null;
    },
    startTokenWatcher(): void {
      if (!this.token) {
        this.isTokenExpired = true;
        this.logout();
        navigateTo("/");
      }

      this.intervalId = window.setInterval(() => {
        this.checkTokenExpiration();
      }, 1000);
    },
    stopTokenWatcher(): void {
      if (this.intervalId !== null) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
    },
    async checkTokenExpiration() {
      if (!this.token || !this.jwtPayload) {
        this.isTokenExpired = true;
        return;
      }

      try {
        const expirationTime = this.jwtPayload?.exp * 1000;
        const currentTime = Date.now();
        
        if (currentTime >= expirationTime) {
          this.isTokenExpired = true;
          this.clear(); 
          this.logout();
          await navigateTo("/");
        }
      } catch (error) {
        this.isTokenExpired = true;
        this.clear();
      }
    },
    initStore(): void {
      if (this.token) {
        const decoded = jwtDecode<JwtPayload>(this.token);
        this.jwtPayload = decoded

        this.startTokenWatcher();
      }
    },
    logout(): void {
      this.jwtPayload = null
      this.token = null
    }
  },

  persist: true,
});
