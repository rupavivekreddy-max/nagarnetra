import { api } from "./api";
import { saveSession, clearSession, AppUser } from "@/context/AuthContext";

export const registerUser = async (
  fullName: string,
  email: string,
  password: string,
  role: "citizen" | "officer" = "citizen"
): Promise<AppUser> => {
  const { user } = await api<{ user: AppUser }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ fullName, email, password, role }),
  });
  return user;
};

export const loginUser = async (email: string, password: string): Promise<AppUser> => {
  const { user } = await api<{ user: AppUser }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  saveSession(user);
  return user;
};

export const logoutUser = async () => {
  clearSession();
};
