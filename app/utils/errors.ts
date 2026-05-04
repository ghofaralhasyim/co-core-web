import type { ZodFormattedError } from "zod";

export type ValidationError<T> = {
  type: "validation";
  errors: ZodFormattedError<T>;
};

export type NetworkError = {
  type: "network";
  message: string;
  statusCode?: number;
  data?: unknown;
};

export type AppError<T = unknown> =
  | ValidationError<T>
  | NetworkError;

/**
 * Convert Nuxt $fetch error into  network error
 */
export function toNetworkError(e: any): NetworkError {
  return {
    type: "network",
    message: e?.data?.error || e?.error || "Request failed",
    statusCode: e?.statusCode,
    data: e?.data,
  };
}

/**
 * Helper to throw a validation error
 */
export function validationError<T>(
  errors: ZodFormattedError<T>
): ValidationError<T> {
  return {
    type: "validation",
    errors,
  };
}

/**
 * Type guard helpers
 */
export function isValidationError<T>(
  error: unknown
): error is ValidationError<T> {
  return (error as ValidationError<T>)?.type === "validation";
}

export function isNetworkError(error: unknown): error is NetworkError {
  return (error as NetworkError)?.type === "network";
}
