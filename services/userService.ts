import { api } from "./api";

export interface Officer {
  uid: string;
  fullName: string;
  email: string;
  department?: string;
}

export const getOfficers = async (): Promise<Officer[]> => {
  const { users } = await api<{ users: Officer[] }>("/api/users?role=officer");
  return users;
};
