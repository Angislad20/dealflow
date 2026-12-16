import { createSignal } from "solid-js";

export interface AuthOrganization {
  id: string;
  name: string;
}

export interface AuthUser {
  id: string;
  organization_id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface AuthSession {
  access_token: string;
  token_type: string;
  user: AuthUser;
  organization: AuthOrganization;
}

const STORAGE_KEY = "dealflow-auth-v2";

function loadInitialSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed?.access_token && parsed?.user?.id && parsed?.organization?.id) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

const [authSession, setAuthSessionSignal] = createSignal<AuthSession | null>(loadInitialSession());

export { authSession };

export function isAuthenticated(): boolean {
  return authSession() !== null;
}

export function getAccessToken(): string | null {
  return authSession()?.access_token ?? null;
}

export function setAuthSession(session: AuthSession): void {
  setAuthSessionSignal(session);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }
}

export function clearAuthSession(): void {
  setAuthSessionSignal(null);
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}
