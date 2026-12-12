import * as accountService from '../services/account.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/apiResponse.js';
import { clearAuthCookies } from '../utils/cookies.js';

export const changePassword = asyncHandler(async (req, res) => {
  const data = await accountService.changePassword(req.auth.userId, req.auth.sessionId, req.body);
  return ok(res, { message: 'Password updated. Other devices were signed out.', data });
});

export const listSessions = asyncHandler(async (req, res) => {
  const data = await accountService.listSessions(req.auth.userId, req.auth.sessionId);
  return ok(res, { message: 'Active sessions', data });
});

export const revokeSession = asyncHandler(async (req, res) => {
  const data = await accountService.revokeSession(req.auth.userId, req.params.id);
  return ok(res, { message: 'Session signed out', data });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const data = await accountService.deleteAccount(req.auth.userId, req.body);
  clearAuthCookies(res);
  return ok(res, { message: 'Your account has been deleted', data });
});
