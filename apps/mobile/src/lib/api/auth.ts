import { apiClient } from './client';
import type { AuthSession, User } from './types';

export const login = (email: string, password: string) =>
  apiClient.request<AuthSession>('/auth/login', { method: 'POST', auth: 'none', body: { email, password }, replayable: false, skipAuthRefresh: true });

export const register = (email: string, password: string, displayName: string) =>
  apiClient.request<AuthSession>('/auth/register', { method: 'POST', auth: 'none', body: { email, password, displayName }, replayable: false, skipAuthRefresh: true });

export const refresh = (refreshToken: string) =>
  apiClient.request<AuthSession>('/auth/refresh', { method: 'POST', auth: 'none', body: { refreshToken }, replayable: false, skipAuthRefresh: true });

export const logout = () => apiClient.request<void>('/auth/logout', { method: 'POST', replayable: false, skipAuthRefresh: true });
export const updateProfile = (displayName: string) => apiClient.request<User>('/profiles', { method: 'PATCH', body: { displayName } });
export const changePassword = (currentPassword: string, newPassword: string) =>
  apiClient.request<void>('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } });
export const deleteAccount = () => apiClient.request<void>('/auth/account', { method: 'DELETE', replayable: true });
