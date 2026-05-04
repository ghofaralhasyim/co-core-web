import * as z from "zod";

export interface User {
  id: string;
  email: string;
  name: string;
  created_at: string;
  updated_at: string;
  gender: "male" | "female";
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface RegisterResponse {
  token: string;
  user: User;
}

export const LoginSchema = z.object({
  email: z.email({ message: "Invalid email" }),
  password: z.string().min(7, { message: "Minimum password lenght is 7 char" }),
});

export type LoginPayload = z.infer<typeof LoginSchema>;

export const RegisterSchema = z
  .object({
    email: z.email({ message: "Invalid email" }),
    password: z.string().min(7, { message: "Minimum password lenght is 7 char" }),
    confirm_password: z.string().min(7, { message: "Minimum password lenght is 7 char" }),
    gender: z.enum(["male", "female"], {
      message: "Gender must be male or female",
    }),
    name: z.string().min(4, { message: "Minimum name length is 4 char" }),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Confirm password does not match",
    path: ["confirm_password"],
  });

export type RegisterPayload = z.infer<typeof RegisterSchema>;

export function useAuth() {
  const config = useRuntimeConfig();
  const baseURL = config.public.apiEngineUrl;

  const authStore = useAuthStore();

  const login = async (payload: LoginPayload) => {
    const parsed = LoginSchema.safeParse(payload);
    if (!parsed.success) {
      throw validationError<LoginPayload>(parsed.error.format());
    }

    try {
      const res = await $fetch<LoginResponse>(`${baseURL}/v1/auth/login`, {
        method: "POST",
        body: parsed.data,
      });

      const token = res.token;
      if (token) authStore.setToken(token);

      return res;
    } catch (e: any) {
      throw toNetworkError(e);
    }
  };

  const register = async (payload: RegisterPayload) => {
    const parsed = RegisterSchema.safeParse(payload);
    if (!parsed.success) {
      throw validationError<RegisterPayload>(parsed.error.format());
    }

    try {
      const res = await $fetch<RegisterResponse>(`${baseURL}/v1/auth/register`, {
        method: "POST",
        body: parsed.data,
      });

      const token = res.token;
      if (token) authStore.setToken(token);

      return res;
    } catch (e: any) {
      throw toNetworkError(e);
    }
  };

  return {
    login,
    register,
  };
}