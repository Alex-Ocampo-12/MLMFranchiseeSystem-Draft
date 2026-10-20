import type { DemoUser } from "@/types/domain";
import { isEmail } from "@/utils/format";
import { mockDb } from "@/mocks/mockDb";
export interface AuthService {
  restore: () => Promise<DemoUser | null>;
  signIn: (email: string, password: string) => Promise<DemoUser>;
  signOut: () => Promise<void>;
}
let demoSession: DemoUser | null = null;
export const authService: AuthService = {
  async restore() {
    if (!demoSession) return null;
    const profile = mockDb
      .read()
      .users.find((user) => user.id === demoSession!.id);
    return profile?.active ? { ...profile, email: demoSession.email } : null;
  },
  async signIn(email, password) {
    if (!isEmail(email) || password.length < 6)
      throw new Error(
        "Enter a valid email and a password of at least 6 characters.",
      );
    await new Promise((resolve) => setTimeout(resolve, 400));
    const profile =
      mockDb
        .read()
        .users.find(
          (user) => user.email.toLowerCase() === email.toLowerCase(),
        ) ?? mockDb.read().users[0];
    if (!profile.active) throw new Error("This account is inactive.");
    demoSession = { ...profile, email };
    return demoSession;
  },
  async signOut() {
    demoSession = null;
  },
};
