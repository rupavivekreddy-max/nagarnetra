"use client";

/**
 * Simple session: after login the user object is kept in localStorage.
 * (Good enough for a hackathon demo — no external auth service needed.)
 */
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export interface AppUser {
  uid: string;
  email: string | null;
  role: "citizen" | "admin" | "officer";
  fullName?: string;
  displayName?: string | null;
  department?: string | null;
}

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
}

const KEY = "nagarnetra_user";
const EVENT = "nagarnetra-auth";

export function saveSession(user: AppUser) {
  localStorage.setItem(KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(EVENT));
}

export function clearSession() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

function readSession(): AppUser | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const u = JSON.parse(raw);
    return { ...u, displayName: u.fullName ?? u.displayName };
  } catch {
    return null;
  }
}

const AuthContext = createContext<AuthContextType>({ user: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sync = () => setUser(readSession());
    sync();
    setLoading(false);
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync); // other tabs
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return <AuthContext.Provider value={{ user, loading }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
