import { api } from "./api";

/** Uploads a photo to the app's own storage (./data/uploads) */
export const uploadImage = async (file: File): Promise<{ url: string }> => {
  const form = new FormData();
  form.append("file", file);
  return api<{ url: string }>("/api/upload", { method: "POST", body: form });
};
