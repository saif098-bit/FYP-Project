import type { OtpSent, User } from '../types'
import { request } from './client'

export type AdminLoginChallenge = OtpSent & { requires_admin_code: true }

export const authApi = {
  register: (p: { name: string; email: string; password: string; confirm_password: string }) =>
    request<OtpSent>('/auth/register', { method: 'POST', body: p }),
  verifyEmail: (email: string, code: string) =>
    request<User>('/auth/verify-email', { method: 'POST', body: { email, code } }),
  resendVerification: (email: string) =>
    request<OtpSent>('/auth/resend-verification', { method: 'POST', body: { email } }),
  login: (p: { email: string; password: string; remember_me: boolean }) =>
    request<User | AdminLoginChallenge>('/auth/login', { method: 'POST', body: p }),
  verifyAdminLogin: (code: string) => request<User>('/auth/admin/verify', { method: 'POST', body: { code } }),
  resendAdminLogin: () => request<AdminLoginChallenge>('/auth/admin/resend', { method: 'POST' }),
  changeAdminPassword: (p: { current_password: string; password: string; confirm_password: string }) =>
    request<{ message: string }>('/auth/admin/password', { method: 'PUT', body: p }),
  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),
  me: (signal?: AbortSignal) => request<User>('/auth/me', { signal }),
  forgotPassword: (email: string) => request<OtpSent>('/auth/forgot-password', { method: 'POST', body: { email } }),
  verifyResetCode: (email: string, code: string) =>
    request<{ reset_token: string }>('/auth/verify-reset-code', { method: 'POST', body: { email, code } }),
  resetPassword: (p: { reset_token: string; password: string; confirm_password: string }) =>
    request<{ message: string }>('/auth/reset-password', { method: 'POST', body: p }),
}
