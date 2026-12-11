
import { Platform } from "react-native";
import type { ManagedUser } from "@/types/domain";

export type AuthenticatedUser = ManagedUser;

// ======================================================
// CONFIGURATION
// ======================================================

const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? ""
).replace(/\/+$/, "");

const IS_WEB = Platform.OS === "web";

const REFRESH_BUFFER_MS = 60_000;

const WEB_LOCK_NAME = "mlm-auth-lock-v1";
const CHANNEL_NAME = "mlm-auth-channel-v1";
const REVISION_KEY = "mlm.auth.revision.v1";

const PEER_TIMEOUT_MS = 500;

// ======================================================
// API TYPES
// ======================================================

interface AuthSession {
  access_token: string;
  refresh_token?: string;
  token_type: string;
  expires_in: number;
  session_id: string;
  session_expires_at: string;
  remember_me: boolean;
}

interface LoginResponse {
  success: boolean;
  message: string;
  user: AuthenticatedUser;
  session: AuthSession;
}

interface RefreshResponse {
  success: boolean;
  message: string;
  session: AuthSession;
}

interface SessionValidationResponse {
  success: boolean;
  message: string;
  user: AuthenticatedUser;
  session_id: string;
  session_expires_at: string;
  remember_me: boolean;
}

interface LogoutResponse {
  success: boolean;
  message: string;
  session_revoked?: boolean;
  provider_revoked: boolean;
}

interface ApiErrorResponse {
  detail?: {
    code?: string;
    message?: string;
    retry_after_seconds?: number;
    attempts_remaining?: number;
  };
}

// ======================================================
// CUSTOM API ERROR
// ======================================================

export class AuthApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryAfterSeconds?: number;
  readonly attemptsRemaining?: number;

  constructor(
    message: string,
    status: number,
    code: string,
    retryAfterSeconds?: number,
    attemptsRemaining?: number,
  ) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
    this.attemptsRemaining = attemptsRemaining;
  }
}

// ======================================================
// HTTP API CLIENT
// ======================================================

async function apiRequest<T>(
  path: string,
  method: "GET" | "POST",
  body?: object,
  accessToken?: string,
  includeCookies = false,
): Promise<T> {
  if (!API_BASE_URL) {
    throw new AuthApiError(
      "API configuration is missing.",
      0,
      "API_NOT_CONFIGURED",
    );
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      credentials: includeCookies ? "include" : "omit",
      body:
        body === undefined
          ? undefined
          : JSON.stringify(body),
    });
  } catch {
    throw new AuthApiError(
      "Unable to connect to the server. Please try again.",
      0,
      "API_UNAVAILABLE",
    );
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = (data as ApiErrorResponse | null)?.detail;

    let message =
      detail?.message ?? "Authentication request failed.";

    const code =
      detail?.code ?? "AUTH_REQUEST_FAILED";

    const retryHeader = response.headers.get("Retry-After");

    const headerSeconds = retryHeader
      ? Number(retryHeader)
      : undefined;

    const retryAfterSeconds =
      detail?.retry_after_seconds ??
      (
        headerSeconds !== undefined &&
          Number.isFinite(headerSeconds) &&
          headerSeconds > 0
          ? headerSeconds
          : undefined
      );

    if (
      code === "ACCOUNT_LOCKED" &&
      typeof retryAfterSeconds === "number"
    ) {
      message =
        "Too many failed login attempts. " +
        `Please try again in ${Math.ceil(
          retryAfterSeconds / 60,
        )} minute(s).`;
    }

    if (
      code === "INVALID_CREDENTIALS" &&
      typeof detail?.attempts_remaining === "number"
    ) {
      message +=
        ` Attempts remaining: ${detail.attempts_remaining}.`;
    }

    if (code === "VALIDATION_ERROR") {
      message =
        "Please enter a valid email address and password.";
    }

    throw new AuthApiError(
      message,
      response.status,
      code,
      retryAfterSeconds,
      detail?.attempts_remaining,
    );
  }

  if (!data || typeof data !== "object") {
    throw new AuthApiError(
      "The server returned an invalid response.",
      response.status,
      "INVALID_API_RESPONSE",
    );
  }

  return data as T;
}

// ======================================================
// BROWSER COORDINATION TYPES
// ======================================================

type AuthEvent = "login" | "refresh" | "logout";

interface RevisionMarker {
  revision: string;
  kind: AuthEvent;
}

interface SharedSession {
  revision: string;
  session: Omit<AuthSession, "refresh_token">;
  accessExpiresAt: number;
}

type ChannelMessage =
  | {
    type: "request";
    revision: string;
  }
  | {
    type: "session";
    snapshot: SharedSession;
  };

// ======================================================
// SESSION STATE
// ======================================================

let currentSession: AuthSession | null = null;
let currentRevision: string | null = null;
let accessTokenExpiresAt = 0;

let peerSession: SharedSession | null = null;
let channel: BroadcastChannel | null = null;

// ======================================================
// AUTHENTICATION REVISION
//
// Only non-secret synchronization metadata is stored
// in localStorage. No tokens or passwords.
// ======================================================

function readMarker(): RevisionMarker | null {
  if (!IS_WEB || typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(REVISION_KEY);

  if (!raw) return null;

  try {
    const marker = JSON.parse(raw) as RevisionMarker;

    if (
      typeof marker.revision !== "string" ||
      !["login", "refresh", "logout"].includes(marker.kind)
    ) {
      return null;
    }

    return marker;
  } catch {
    return null;
  }
}

// ======================================================
// BUILD SHAREABLE ACCESS TOKEN SNAPSHOT
//
// Refresh tokens are explicitly excluded.
// ======================================================

function createSnapshot(): SharedSession | null {
  if (
    !IS_WEB ||
    !currentSession ||
    !currentRevision
  ) {
    return null;
  }

  return {
    revision: currentRevision,
    accessExpiresAt: accessTokenExpiresAt,

    session: {
      access_token: currentSession.access_token,
      token_type: currentSession.token_type,
      expires_in: currentSession.expires_in,
      session_id: currentSession.session_id,
      session_expires_at: currentSession.session_expires_at,
      remember_me: currentSession.remember_me,
    },
  };
}

// ======================================================
// INITIALIZE BROADCAST CHANNEL
// ======================================================

function getChannel(): BroadcastChannel {
  if (
    typeof window === "undefined" ||
    typeof BroadcastChannel === "undefined" ||
    !window.navigator.locks ||
    typeof window.crypto.randomUUID !== "function"
  ) {
    throw new AuthApiError(
      "This browser does not support secure session coordination.",
      0,
      "AUTH_SYNC_UNAVAILABLE",
    );
  }

  if (channel) return channel;

  channel = new BroadcastChannel(CHANNEL_NAME);

  channel.onmessage = (
    event: MessageEvent<ChannelMessage>,
  ) => {
    try {
      const message = event.data;
      const marker = readMarker();

      if (!marker || marker.kind === "logout") {
        return;
      }

      if (message.type === "request") {
        if (message.revision !== marker.revision) {
          return;
        }

        const local = createSnapshot();

        const snapshot =
          local?.revision === marker.revision
            ? local
            : peerSession?.revision === marker.revision
              ? peerSession
              : null;

        if (
          snapshot &&
          snapshot.accessExpiresAt > Date.now()
        ) {
          channel?.postMessage({
            type: "session",
            snapshot,
          });
        }
      }

      if (message.type === "session") {
        const snapshot = message.snapshot;

        if (
          snapshot?.revision === marker.revision &&
          typeof snapshot.session?.access_token === "string" &&
          typeof snapshot.session?.session_id === "string" &&
          Number.isFinite(snapshot.accessExpiresAt)
        ) {
          peerSession = snapshot;
        }
      }
    } catch {
      // Ignore malformed or unavailable peer messages.
      // Backend validation remains authoritative.
    }
  };

  return channel;
}

// ======================================================
// PUBLISH AUTHENTICATION CHANGES
// ======================================================

function publishChange(kind: AuthEvent): void {
  if (!IS_WEB) return;

  const browserChannel = getChannel();

  const revision = window.crypto.randomUUID();

  currentRevision = revision;

  const marker: RevisionMarker = {
    revision,
    kind,
  };

  window.localStorage.setItem(
    REVISION_KEY,
    JSON.stringify(marker),
  );

  if (kind === "logout") {
    peerSession = null;
    return;
  }

  const snapshot = createSnapshot();

  if (snapshot) {
    peerSession = snapshot;

    browserChannel.postMessage({
      type: "session",
      snapshot,
    });
  }
}

// ======================================================
// REQUEST LATEST ACCESS TOKEN FROM ANOTHER TAB
// ======================================================

async function requestPeerSession(
  revision: string,
): Promise<SharedSession | null> {
  const browserChannel = getChannel();

  if (
    peerSession?.revision === revision &&
    peerSession.accessExpiresAt > Date.now()
  ) {
    return peerSession;
  }

  return new Promise((resolve) => {
    const finish = (snapshot: SharedSession | null) => {
      clearTimeout(timer);

      browserChannel.removeEventListener(
        "message",
        handleMessage,
      );

      resolve(snapshot);
    };

    const handleMessage = (
      event: MessageEvent<ChannelMessage>,
    ) => {
      const message = event.data;

      if (
        message.type === "session" &&
        message.snapshot?.revision === revision &&
        typeof message.snapshot.session?.access_token === "string" &&
        typeof message.snapshot.session?.session_id === "string" &&
        Number.isFinite(message.snapshot.accessExpiresAt) &&
        message.snapshot.accessExpiresAt > Date.now()
      ) {
        finish(message.snapshot);
      }
    };

    const timer = setTimeout(
      () => finish(null),
      PEER_TIMEOUT_MS,
    );

    browserChannel.addEventListener(
      "message",
      handleMessage,
    );

    browserChannel.postMessage({
      type: "request",
      revision,
    });
  });
}

// ======================================================
// CLEAR IN-MEMORY SESSION
// ======================================================

function clearSession(): void {
  currentSession = null;
  currentRevision = null;
  accessTokenExpiresAt = 0;
  peerSession = null;
}

// ======================================================
// STORE NEW SESSION
// ======================================================

function storeSession(
  session: AuthSession,
  kind: "login" | "refresh",
): void {
  if (
    !session?.access_token ||
    !session?.session_id ||
    !Number.isFinite(
      Date.parse(session.session_expires_at),
    ) ||
    !Number.isFinite(session.expires_in) ||
    session.expires_in <= 0 ||
    (!IS_WEB && !session.refresh_token)
  ) {
    throw new AuthApiError(
      "Unable to establish an authenticated session.",
      500,
      "INVALID_SESSION_RESPONSE",
    );
  }

  currentSession = { ...session };

  accessTokenExpiresAt =
    Date.now() + session.expires_in * 1000;

  if (IS_WEB) {
    delete currentSession.refresh_token;

    publishChange(kind);
  }
}

// ======================================================
// ADOPT ACCESS TOKEN FROM ANOTHER TAB
// ======================================================

function adoptPeerSession(
  snapshot: SharedSession,
): void {
  currentSession = {
    ...snapshot.session,
  };

  delete currentSession.refresh_token;

  currentRevision = snapshot.revision;
  accessTokenExpiresAt = snapshot.accessExpiresAt;
}

// ======================================================
// TERMINAL SESSION ERRORS
// ======================================================

function isSessionRejected(
  error: unknown,
): boolean {
  return (
    error instanceof AuthApiError &&
    (
      error.status === 401 ||
      (
        error.status === 403 &&
        error.code !== "INVALID_REQUEST_ORIGIN"
      )
    )
  );
}

// ======================================================
// SERIALIZE OPERATIONS
//
// Native: per-app queue.
// Web: per-tab queue + browser-wide exclusive lock.
// ======================================================

let operationQueue: Promise<void> = Promise.resolve();

function serialize<T>(
  operation: () => Promise<T>,
): Promise<T> {
  const result = operationQueue.then(async () => {
    if (IS_WEB) {
      getChannel();

      // Verify that synchronization metadata is accessible.
      readMarker();

      return window.navigator.locks.request(
        WEB_LOCK_NAME,
        { mode: "exclusive" },
        operation,
      );
    }

    return operation();
  });

  operationQueue = result.then(
    () => undefined,
    () => undefined,
  );

  return result;
}

// ======================================================
// REFRESH ACCESS TOKEN
// ======================================================

async function refreshSession(): Promise<void> {
  const previousSessionId =
    currentSession?.session_id;

  let result: RefreshResponse;

  if (IS_WEB) {
    result = await apiRequest<RefreshResponse>(
      "/auth/web/refresh",
      "POST",
      undefined,
      undefined,
      true,
    );
  } else {
    const refreshToken = currentSession?.refresh_token;

    if (!refreshToken) {
      throw new AuthApiError(
        "Please log in to continue.",
        401,
        "REFRESH_TOKEN_REQUIRED",
      );
    }

    result = await apiRequest<RefreshResponse>(
      "/auth/refresh",
      "POST",
      {
        refresh_token: refreshToken,
      },
    );
  }

  if (!result.success || !result.session) {
    throw new AuthApiError(
      "Unable to refresh your session.",
      500,
      "INVALID_REFRESH_RESPONSE",
    );
  }

  if (
    previousSessionId &&
    result.session.session_id !== previousSessionId
  ) {
    throw new AuthApiError(
      "Your session has changed. Please log in again.",
      401,
      "SESSION_MISMATCH",
    );
  }

  storeSession(result.session, "refresh");
}

// ======================================================
// VALIDATE SESSION AGAINST BACKEND
// ======================================================

async function validateCurrentSession():
  Promise<AuthenticatedUser> {
  if (!currentSession) {
    throw new AuthApiError(
      "Authentication is required.",
      401,
      "ACCESS_TOKEN_REQUIRED",
    );
  }

  const result =
    await apiRequest<SessionValidationResponse>(
      "/auth/me",
      "GET",
      undefined,
      currentSession.access_token,
    );

  if (
    !result.success ||
    result.user?.active !== true ||
    !Array.isArray(result.user.access) ||
    result.session_id !== currentSession.session_id
  ) {
    throw new AuthApiError(
      "Your session is no longer valid.",
      401,
      "INVALID_SESSION",
    );
  }

  return result.user;
}

// ======================================================
// SYNCHRONIZE WITH OTHER TABS
// ======================================================

async function synchronizeSession(
  allowCookieRestore: boolean,
): Promise<AuthenticatedUser | null> {
  let refreshed = false;

  try {
    if (IS_WEB) {
      const marker = readMarker();

      // Another tab has logged out.

      if (marker?.kind === "logout") {
        clearSession();
        return null;
      }

      // Another tab has logged in or rotated tokens.

      if (
        marker &&
        currentRevision !== marker.revision
      ) {
        const snapshot = await requestPeerSession(
          marker.revision,
        );

        if (snapshot) {
          adoptPeerSession(snapshot);
        } else {
          // No active peer available.
          // Restore using the latest HttpOnly cookie.

          clearSession();

          await refreshSession();

          refreshed = true;
        }
      }
    }

    if (!currentSession) {
      if (!IS_WEB || !allowCookieRestore) {
        return null;
      }

      await refreshSession();

      refreshed = true;
    }

    if (
      Date.now() >=
      accessTokenExpiresAt - REFRESH_BUFFER_MS
    ) {
      await refreshSession();

      refreshed = true;
    }

    try {
      return await validateCurrentSession();
    } catch (error) {
      // Recover once from an invalid access token.

      if (
        !refreshed &&
        error instanceof AuthApiError &&
        error.status === 401
      ) {
        await refreshSession();

        return await validateCurrentSession();
      }

      throw error;
    }
  } catch (error) {
    if (isSessionRejected(error)) {
      clearSession();
      return null;
    }

    throw error;
  }
}

// ======================================================
// CROSS-TAB AUTHENTICATION EVENTS
// ======================================================

function subscribe(
  listener: (event: AuthEvent) => void,
): () => void {
  if (!IS_WEB || typeof window === "undefined") {
    return () => { };
  }

  const handleStorage = (event: StorageEvent) => {
    if (
      event.key !== REVISION_KEY &&
      event.key !== null
    ) {
      return;
    }

    try {
      const marker = readMarker();

      if (!marker) {
        listener("logout");
        return;
      }

      // Ignore obsolete events that arrived late.

      if (
        event.key === REVISION_KEY &&
        event.newValue !==
        window.localStorage.getItem(REVISION_KEY)
      ) {
        return;
      }

      if (marker.revision === currentRevision) {
        return;
      }

      listener(marker.kind);
    } catch {
      listener("logout");
    }
  };

  window.addEventListener(
    "storage",
    handleStorage,
  );

  return () => {
    window.removeEventListener(
      "storage",
      handleStorage,
    );
  };
}

// ======================================================
// AUTH SERVICE INTERFACE
// ======================================================

export interface AuthService {
  restore: () => Promise<AuthenticatedUser | null>;
  maintain: () => Promise<AuthenticatedUser | null>;

  signIn: (
    email: string,
    password: string,
    rememberMe?: boolean,
  ) => Promise<AuthenticatedUser>;

  signOut: () => Promise<void>;

  subscribe: (
    listener: (event: AuthEvent) => void,
  ) => () => void;
}

// ======================================================
// AUTHENTICATION SERVICE
// ======================================================

export const authService: AuthService = {
  subscribe,

  restore() {
    return serialize(
      () => synchronizeSession(true),
    );
  },

  maintain() {
    return serialize(
      () => synchronizeSession(false),
    );
  },

  // ====================================================
  // LOGIN
  // ====================================================

  signIn(
    email,
    password,
    rememberMe = false,
  ) {
    return serialize(async () => {
      const normalizedEmail =
        email.trim().toLowerCase();

      if (!normalizedEmail || !password) {
        throw new AuthApiError(
          "Email and password are required.",
          422,
          "VALIDATION_ERROR",
        );
      }

      const result =
        await apiRequest<LoginResponse>(
          IS_WEB
            ? "/auth/web/login"
            : "/auth/login",
          "POST",
          {
            email: normalizedEmail,
            password,
            remember_me: rememberMe,
          },
          undefined,
          IS_WEB,
        );

      if (
        !result.success ||
        result.user?.active !== true ||
        !Array.isArray(result.user.access)
      ) {
        throw new AuthApiError(
          "Unable to establish an authenticated session.",
          500,
          "INVALID_LOGIN_RESPONSE",
        );
      }

      storeSession(result.session, "login");

      return result.user;
    });
  },

  // ====================================================
  // LOGOUT
  // ====================================================

  signOut() {
    return serialize(async () => {
      if (IS_WEB) {
        const marker = readMarker();

        if (marker?.kind === "logout") {
          clearSession();
          return;
        }

        // Use the most recent access token when available.

        if (
          marker &&
          currentRevision !== marker.revision
        ) {
          const snapshot = await requestPeerSession(
            marker.revision,
          );

          if (snapshot) {
            adoptPeerSession(snapshot);
          } else {
            clearSession();
          }
        }

        const accessToken =
          currentSession?.access_token;

        const result =
          await apiRequest<LogoutResponse>(
            "/auth/web/logout",
            "POST",
            undefined,
            accessToken,
            true,
          );

        if (!result.success) {
          throw new AuthApiError(
            "Unable to complete logout.",
            503,
            "LOGOUT_FAILED",
          );
        }

        // Fallback if the cookie was already missing.

        if (
          result.session_revoked !== true &&
          accessToken
        ) {
          try {
            await apiRequest<LogoutResponse>(
              "/auth/logout",
              "POST",
              undefined,
              accessToken,
            );
          } catch (error) {
            if (!isSessionRejected(error)) {
              throw error;
            }
          }
        }

        clearSession();

        publishChange("logout");

      } else {
        const accessToken =
          currentSession?.access_token;

        if (accessToken) {
          try {
            await apiRequest<LogoutResponse>(
              "/auth/logout",
              "POST",
              undefined,
              accessToken,
            );
          } catch (error) {
            if (!isSessionRejected(error)) {
              throw error;
            }
          }
        }

        clearSession();
      }
    });
  },
};
