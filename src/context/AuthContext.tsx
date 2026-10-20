import { authService } from "@/services/authService";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import type { AuthAccess } from "@/enums";
import type { DemoUser } from "@/types/domain";
import { queryCache } from "./queryState";
import { useMockData } from "@/hooks/useMockData";
interface AuthValue {
  user: DemoUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  can: (access: AuthAccess) => boolean;
  returnTo: string;
  setReturnTo: (path: string) => void;
}
const AuthContext = createContext<AuthValue | null>(null);
export function AuthProvider({ children }: PropsWithChildren) {
  const { users } = useMockData();
  const [user, setUser] = useState<DemoUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [returnTo, setReturnTo] = useState("/dashboard");
  const profile = user
    ? users.find((profile) => profile.id === user.id)
    : undefined;
  const effectiveUser =
    user && profile?.active ? { ...profile, email: user.email } : null;
  useEffect(() => {
    let active = true;
    authService
      .restore()
      .then((session) => {
        if (active) {
          setUser(session);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const signIn = async (email: string, password: string) => {
    setUser(await authService.signIn(email, password));
  };
  const signOut = () => {
    void authService.signOut();
    setUser(null);
    setReturnTo("/dashboard");
    queryCache.clear();
  };
  return (
    <AuthContext.Provider
      value={{
        user: effectiveUser,
        loading,
        signIn,
        signOut,
        can: (access) => !!effectiveUser?.access.includes(access),
        returnTo,
        setReturnTo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider is required");
  return value;
}
