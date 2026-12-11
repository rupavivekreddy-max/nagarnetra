import { api } from "./api";

export async function getNotifications(userId: string) {
  const { notifications } = await api<{ notifications: any[] }>(
    `/api/notifications?userId=${encodeURIComponent(userId)}`
  );
  return notifications;
}

// Kept for the officer page
export const getOfficerNotifications = getNotifications;

export async function markAllRead(userId: string) {
  return api("/api/notifications", { method: "PATCH", body: JSON.stringify({ userId }) });
}
