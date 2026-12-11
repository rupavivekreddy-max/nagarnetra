import { api } from "./api";
import { Complaint } from "@/types/complaint";

type WithId = Complaint & { id: string };

export const createComplaint = async (complaint: Complaint): Promise<string> => {
  const { id } = await api<{ id: string }>("/api/complaints", {
    method: "POST",
    body: JSON.stringify(complaint),
  });
  return id;
};

export const getComplaintById = async (id: string): Promise<WithId | null> => {
  try {
    const { complaint } = await api<{ complaint: WithId }>(`/api/complaints/${id}`);
    return complaint;
  } catch {
    return null;
  }
};

export const getAllComplaints = async (): Promise<WithId[]> =>
  (await api<{ complaints: WithId[] }>("/api/complaints")).complaints;

export const getUserComplaints = async (userId: string): Promise<WithId[]> =>
  (await api<{ complaints: WithId[] }>(`/api/complaints?userId=${encodeURIComponent(userId)}`)).complaints;

export const getOfficerComplaints = async (officerId: string): Promise<WithId[]> =>
  (await api<{ complaints: WithId[] }>(`/api/complaints?assignedTo=${encodeURIComponent(officerId)}&active=1`)).complaints;

export const updateComplaint = async (id: string, data: Partial<Complaint>) =>
  api(`/api/complaints/${id}`, { method: "PATCH", body: JSON.stringify(data) });

export const updateComplaintStatus = async (id: string, status: Complaint["status"]) =>
  updateComplaint(id, { status });

export const deleteComplaint = async (id: string) =>
  api(`/api/complaints/${id}`, { method: "DELETE" });

export const assignComplaintToOfficer = async (id: string, officerId: string) =>
  api<{ assignedToName?: string }>(`/api/complaints/${id}/assign`, {
    method: "POST",
    body: JSON.stringify({ officerId }),
  });
