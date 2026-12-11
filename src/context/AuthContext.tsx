
import {
  authService,
  type AuthenticatedUser,
} from "@/services/authService";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";

import {
  Alert,
  Platform,
} from "react-native";

import type { AuthAccess } from "@/enums";
import { queryCache } from "./queryState";

// ======================================================
// CONFIGURATION
// ======================================================

const SESSION_CHECK_INTERVAL_MS = 30_000;

// ======================================================
// AUTH CONTEXT INTERFACE
// ======================================================

interface AuthValue {
  user: AuthenticatedUser | null;

  loading: boolean;

  signIn: (
    email: string,
    password: string,
    rememberMe?: boolean,
  ) => Promise<void>;

  signOut: () => void;

  can: (access: AuthAccess) => boolean;

  returnTo: string;

  setReturnTo: (path: string) => void;
}

const AuthContext =
  createContext<AuthValue | null>(null);

// ======================================================
// AUTHENTICATION PROVIDER
// ======================================================

export function AuthProvider({
  children,
}: PropsWithChildren) {
  const [user, setUser] =
    useState<AuthenticatedUser | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [returnTo, setReturnTo] =
    useState("/dashboard");

  const signingOutRef = useRef(false);

  const syncVersionRef = useRef(0);

  const currentUserIdRef = useRef<string | null>(
    null,
  );

  const hasUser = user !== null;

  // ====================================================
  // APPLY AUTHENTICATED USER
  // ====================================================

  const applyUser = useCallback(
    (nextUser: AuthenticatedUser | null) => {
      const nextUserId = nextUser?.id ?? null;

      if (
        currentUserIdRef.current !== nextUserId
      ) {
        queryCache.clear();
      }

      currentUserIdRef.current = nextUserId;

      setUser(nextUser);

      if (!nextUser) {
        setReturnTo("/dashboard");
      }
    },
    [],
  );

  // ====================================================
  // STARTUP RESTORE AND CROSS-TAB SYNCHRONIZATION
  // ====================================================

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const version = ++syncVersionRef.current;

      try {
        const session =
          await authService.restore();

        if (
          active &&
          !signingOutRef.current &&
          version === syncVersionRef.current
        ) {
          applyUser(session);
        }
      } catch {
        if (
          active &&
          version === syncVersionRef.current
        ) {
          console.warn(
            "Session restoration could not be completed.",
          );

          applyUser(null);
        }
      } finally {
        if (
          active &&
          version === syncVersionRef.current
        ) {
          setLoading(false);
        }
      }
    };

    // Listen to login, refresh and logout
    // events from other browser tabs.

    const unsubscribe = authService.subscribe(
      (event) => {
        if (!active) return;

        if (event === "logout") {
          syncVersionRef.current += 1;

          queryCache.clear();

          applyUser(null);

          setLoading(false);

          return;
        }

        if (event === "login") {
          // Prevent previous account data from
          // remaining visible during account changes.

          queryCache.clear();

          applyUser(null);

          setLoading(true);
        }

        void restoreSession();
      },
    );

    void restoreSession();

    return () => {
      active = false;

      unsubscribe();
    };
  }, [applyUser]);

  // ====================================================
  // PERIODIC SESSION VALIDATION
  // ====================================================

  useEffect(() => {
    if (!hasUser) return;

    let active = true;
    let checking = false;

    const checkSession = async () => {
      if (
        !active ||
        checking ||
        signingOutRef.current
      ) {
        return;
      }

      checking = true;

      const version = syncVersionRef.current;

      try {
        const session =
          await authService.maintain();

        if (
          !active ||
          signingOutRef.current ||
          version !== syncVersionRef.current
        ) {
          return;
        }

        applyUser(session);
      } catch {
        if (active) {
          console.warn(
            "Session validation temporarily unavailable.",
          );
        }
      } finally {
        checking = false;
      }
    };

    const timer = setInterval(
      () => {
        void checkSession();
      },
      SESSION_CHECK_INTERVAL_MS,
    );

    const handleFocus = () => {
      void checkSession();
    };

    if (
      Platform.OS === "web" &&
      typeof window !== "undefined"
    ) {
      window.addEventListener(
        "focus",
        handleFocus,
      );
    }

    return () => {
      active = false;

      clearInterval(timer);

      if (
        Platform.OS === "web" &&
        typeof window !== "undefined"
      ) {
        window.removeEventListener(
          "focus",
          handleFocus,
        );
      }
    };
  }, [hasUser, applyUser]);

  // ====================================================
  // LOGIN
  // ====================================================

  const signIn = async (
    email: string,
    password: string,
    rememberMe = false,
  ) => {
    syncVersionRef.current += 1;

    const authenticatedUser =
      await authService.signIn(
        email,
        password,
        rememberMe,
      );

    queryCache.clear();

    applyUser(authenticatedUser);

    setLoading(false);
  };

  // ====================================================
  // LOGOUT
  // ====================================================

  const signOut = () => {
    if (signingOutRef.current) return;

    signingOutRef.current = true;

    syncVersionRef.current += 1;

    void authService
      .signOut()
      .then(() => {
        queryCache.clear();

        applyUser(null);

        setLoading(false);
      })
      .catch(() => {
        const message =
          "Unable to confirm server logout. " +
          "Please check your connection and try again.";

        if (
          Platform.OS === "web" &&
          typeof window !== "undefined"
        ) {
          window.alert(message);
        } else {
          Alert.alert(
            "Logout unsuccessful",
            message,
          );
        }
      })
      .finally(() => {
        signingOutRef.current = false;
      });
  };

  // ====================================================
  // PROVIDE AUTH CONTEXT
  // ====================================================

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signOut,

        can: (access) =>
          user?.active === true &&
          user.access.includes(access),

        returnTo,
        setReturnTo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ======================================================
// AUTH HOOK
// ======================================================

export function useAuth() {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error(
      "AuthProvider is required",
    );
  }

  return value;
}
