
import { Platform } from "react-native";

// ======================================================
// CONFIGURATION
// ======================================================

const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? ""
).replace(/\/+$/, "");

// ======================================================
// API RESPONSE TYPES
// ======================================================

interface ForgotPasswordResponse {
  success: boolean;
  message: string;
}

interface RecoveryStatusResponse {
  success: boolean;
  ready: boolean;
}

interface ResetPasswordResponse {
  success: boolean;
  message: string;
  revoked_sessions: number;
  provider_revoked: boolean;
}

interface ApiErrorResponse {
  detail?: {
    code?: string;
    message?: string;
  };
}

// ======================================================
// CUSTOM RECOVERY ERROR
// ======================================================

export class RecoveryApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(
    message: string,
    status: number,
    code: string,
  ) {
    super(message);

    this.name = "RecoveryApiError";
    this.status = status;
    this.code = code;
  }
}

// ======================================================
// TEMPORARY SUCCESS STATE
//
// No passwords, authorization codes, or tokens
// are stored here.
// ======================================================

let completedReset: ResetPasswordResponse | null = null;

// ======================================================
// SHARED HTTP CLIENT
// ======================================================

async function postRequest<
  T extends { success: boolean },
>(
  path: string,
  expectedStatus: number,
  body?: object,
): Promise<T> {
  if (!API_BASE_URL) {
    throw new RecoveryApiError(
      "API configuration is missing.",
      0,
      "API_NOT_CONFIGURED",
    );
  }

  // Native recovery will be integrated separately.

  if (Platform.OS !== "web") {
    throw new RecoveryApiError(
      "Password recovery is currently available " +
      "through the web application.",
      0,
      "PLATFORM_NOT_SUPPORTED",
    );
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}${path}`,
      {
        method: "POST",
        headers,

        // Required for HttpOnly recovery cookies.

        credentials: "include",

        body:
          body === undefined
            ? undefined
            : JSON.stringify(body),
      },
    );
  } catch {
    throw new RecoveryApiError(
      "Unable to connect to the server. " +
      "Please check your connection.",
      0,
      "API_UNAVAILABLE",
    );
  }

  const data: unknown = await response
    .json()
    .catch(() => null);

  // ====================================================
  // HANDLE API ERRORS
  // ====================================================

  if (response.status !== expectedStatus) {
    const detail =
      (data as ApiErrorResponse | null)?.detail;

    let message =
      typeof detail?.message === "string"
        ? detail.message
        : "Unable to process your password recovery request.";

    if (response.status === 429) {
      message =
        "Too many requests. Please try again later.";
    }

    if (
      response.status === 422 &&
      path === "/auth/forgot-password"
    ) {
      message =
        "Please enter a valid email address.";
    }

    throw new RecoveryApiError(
      message,
      response.status,
      typeof detail?.code === "string"
        ? detail.code
        : "RECOVERY_REQUEST_FAILED",
    );
  }

  // ====================================================
  // VALIDATE API RESPONSE
  // ====================================================

  if (
    !data ||
    typeof data !== "object" ||
    (data as T).success !== true
  ) {
    throw new RecoveryApiError(
      "The server returned an invalid response.",
      response.status,
      "INVALID_API_RESPONSE",
    );
  }

  return data as T;
}

// ======================================================
// PASSWORD RECOVERY SERVICE
// ======================================================

export const passwordRecoveryService = {

  // ====================================================
  // 1. REQUEST PASSWORD RESET EMAIL
  // ====================================================

  async requestReset(
    email: string,
  ): Promise<ForgotPasswordResponse> {
    completedReset = null;

    const normalizedEmail =
      email.trim().toLowerCase();

    if (!normalizedEmail) {
      throw new Error(
        "Please enter your email address.",
      );
    }

    return postRequest<ForgotPasswordResponse>(
      "/auth/forgot-password",
      202,
      {
        email: normalizedEmail,
      },
    );
  },

  // ====================================================
  // 2. CHECK RECOVERY REQUEST
  // ====================================================

  async checkRecovery(): Promise<void> {
    const result =
      await postRequest<RecoveryStatusResponse>(
        "/auth/web/recovery/status",
        200,
      );

    if (result.ready !== true) {
      throw new RecoveryApiError(
        "Recovery request is invalid or expired.",
        400,
        "RECOVERY_NOT_READY",
      );
    }
  },

  // ====================================================
  // 3. RESET PASSWORD
  // ====================================================

  async resetPassword(
    password: string,
    confirmPassword: string,
  ): Promise<ResetPasswordResponse> {
    completedReset = null;

    const result =
      await postRequest<ResetPasswordResponse>(
        "/auth/web/recovery/reset",
        200,
        {
          password,
          confirm_password: confirmPassword,
        },
      );

    completedReset = result;

    return result;
  },

  // ====================================================
  // 4. RETRIEVE COMPLETED RESET RESULT
  // ====================================================

  getCompletedReset(): ResetPasswordResponse | null {
    return completedReset;
  },

  // ====================================================
  // 5. CLEAR COMPLETED RESET RESULT
  // ====================================================

  clearCompletedReset(): void {
    completedReset = null;
  },
};
