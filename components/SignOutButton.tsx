"use client";

import { useRouter } from "next/navigation";
import { logoutUser } from "@/services/authService";

export default function SignOutButton() {
  const router = useRouter();

  const handleSignOut = async () => {
    await logoutUser();
    router.push("/login");
  };

  return (
    <button
      onClick={handleSignOut}
      className="rounded-lg border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition"
    >
      Sign Out
    </button>
  );
}
