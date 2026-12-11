import { api } from "./api";

export const getComplaintStats = async () => api("/api/analytics");
