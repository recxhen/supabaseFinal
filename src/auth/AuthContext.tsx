import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../supabaseClient";
import type { AppUser } from "../types";

interface AuthValue {
  user: User | null;
  profile: AppUser | null;
  ready: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthValue>(null as unknown as AuthValue);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  async function load(uid: string | undefined) {
    if (!uid) {
      setProfile(null);
      return;
    }
    // 只讀自己的列；他人資訊一律走 public_user_info
    const { data } = await supabase
      .from("app_user")
      .select("user_id,name,role,identity_code")
      .eq("user_id", uid)
      .maybeSingle();
    setProfile((data as AppUser) ?? null);
  }

  const uid = session?.user.id;
  useEffect(() => {
    let alive = true;
    setProfileLoading(true);
    load(uid).finally(() => alive && setProfileLoading(false));
    return () => {
      alive = false;
    };
  }, [uid]);

  return (
    <Ctx.Provider
      value={{
        user: session?.user ?? null,
        profile,
        ready: !sessionLoading && !profileLoading,
        refreshProfile: () => load(uid),
        signOut: async () => {
          await supabase.auth.signOut();
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
