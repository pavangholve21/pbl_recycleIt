import { useAuth } from "../context/AuthContext";

export function useRole() {
  const { userRole } = useAuth();
  return userRole;
}