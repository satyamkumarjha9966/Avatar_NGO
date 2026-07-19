import type { AuthUser, LoginResponse, ApiResponse } from '@avataar/shared-types';
import type { LoginInput, RegisterInput } from '@avataar/shared-validation';
import { apiClient } from './api';

const ACCESS_TOKEN_KEY = 'avataar_access_token';

let accessToken: string | null = sessionStorage.getItem(ACCESS_TOKEN_KEY);
let refreshPromise: Promise<string | null> | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
  if (token) {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  }
}

export async function login(input: LoginInput): Promise<LoginResponse & { dashboardPath: string }> {
  const { data } = await apiClient.post<ApiResponse<LoginResponse & { dashboardPath: string }>>(
    '/auth/login',
    input,
  );
  if (!data.success) throw data;
  setAccessToken(data.data.tokens.accessToken);
  return data.data;
}

export async function register(input: RegisterInput): Promise<{ user: AuthUser; message: string }> {
  const { data } = await apiClient.post<ApiResponse<{ user: AuthUser; message: string }>>(
    '/auth/register',
    input,
  );
  if (!data.success) throw data;
  return data.data;
}

export async function logout(): Promise<void> {
  try {
    await apiClient.post('/auth/logout');
  } finally {
    setAccessToken(null);
  }
}

export async function refreshTokens(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const { data } = await apiClient.post<ApiResponse<LoginResponse>>('/auth/refresh');
      if (!data.success) {
        setAccessToken(null);
        return null;
      }
      setAccessToken(data.data.tokens.accessToken);
      return data.data.tokens.accessToken;
    } catch {
      setAccessToken(null);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function getMe(): Promise<AuthUser> {
  const { data } = await apiClient.get<ApiResponse<AuthUser>>('/auth/me');
  if (!data.success) throw data;
  return data.data;
}

export async function forgotPassword(email: string): Promise<string> {
  const { data } = await apiClient.post<ApiResponse<{ message: string }>>('/auth/forgot-password', { email });
  if (!data.success) throw data;
  return data.message;
}

export async function changePassword(
  currentPassword: string,
  password: string,
  confirmPassword: string,
): Promise<void> {
  const { data } = await apiClient.post<ApiResponse<null>>('/auth/change-password', {
    currentPassword,
    password,
    confirmPassword,
  });
  if (!data.success) throw data;
}
