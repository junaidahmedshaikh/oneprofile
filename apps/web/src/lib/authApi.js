import api, { executeRefresh } from './api';

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  requestOtpLogin: (payload) => api.post('/auth/otp/request', payload),
  verifyOtpLogin: (payload) => api.post('/auth/otp/verify', payload),
  resetPassword: (payload) => api.post('/auth/reset-password', payload),
  refresh: () => executeRefresh(),
  // Sends the stored fallback token too, so the server revokes the session even when cookies are blocked.
  logout: () =>
    api
      .post('/auth/logout', { refreshToken: localStorage.getItem('oneprofile_fallback_refresh_token') || undefined })
      .finally(() => localStorage.removeItem('oneprofile_fallback_refresh_token')),
  me: () => api.get('/auth/me'),
  sessions: () => api.get('/auth/sessions'),
  logoutAll: () => api.post('/auth/logout-all', {}),
  changePassword: (payload) => api.post('/auth/change-password', payload),
  revokeSession: (id) => api.delete(`/auth/sessions/${id}`),
  deleteAccount: (payload) => api.delete('/auth/account', { data: payload }),
  googleStart: () => api.get('/auth/google'),
  googleCallback: (payload) => api.post('/auth/google/callback', payload),
  
  // New Email OTP Endpoints
  verifyRegistrationConfirm: (payload) => api.post('/auth/verify-registration/confirm', payload),
  verifyRegistrationResend: (payload) => api.post('/auth/verify-registration/resend', payload),
  forgotPasswordRequest: (payload) => api.post('/auth/forgot-password/request', payload),
  forgotPasswordVerify: (payload) => api.post('/auth/forgot-password/verify', payload),
  changeEmailRequest: (payload) => api.post('/auth/change-email/request', payload),
  changeEmailConfirm: (payload) => api.post('/auth/change-email/confirm', payload)
};
