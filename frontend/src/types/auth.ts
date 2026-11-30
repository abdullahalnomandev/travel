export type UserRole = "admin" | "manager" | "user";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole | string;
  status?: string;
  permissions?: string[];
  admin_role_id?: number | null;
  is_owner?: boolean;
  email_verified?: boolean;
  [key: string]: unknown;
}

export interface LoginResponse {
  message?: string;
  token: string;
  user: AuthUser;
}
