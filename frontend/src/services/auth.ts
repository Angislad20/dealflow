import type { AuthOrganization, AuthSession } from "../stores/auth";
import { apiFetch } from "./api";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  organization_name: string;
  full_name: string;
  email: string;
  password: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}

export function loginUser(payload: LoginPayload): Promise<AuthSession> {
  return apiFetch<AuthSession>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function registerUser(payload: RegisterPayload): Promise<AuthSession> {
  return apiFetch<AuthSession>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentSession(): Promise<AuthSession> {
  return apiFetch<AuthSession>("/auth/me");
}

export function updateOrganizationName(name: string): Promise<AuthOrganization> {
  return apiFetch<AuthOrganization>("/auth/organization", {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
}

export function changePassword(payload: ChangePasswordPayload): Promise<void> {
  return apiFetch<void>("/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
