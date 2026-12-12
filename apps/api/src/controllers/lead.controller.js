import * as leadService from '../services/lead.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/apiResponse.js';
import { LEAD_STATUSES } from '../models/Lead.js';

export const createLead = asyncHandler(async (req, res) => {
  const data = await leadService.createLead(req.params.slug, req.body);
  return ok(res, { message: 'Enquiry sent', data, statusCode: 201 });
});

export const recordEvent = asyncHandler(async (req, res) => {
  const data = await leadService.recordProfileEvent(req.params.slug, req.body);
  return ok(res, { message: 'Recorded', data, statusCode: 201 });
});

export const listLeads = asyncHandler(async (req, res) => {
  const status = LEAD_STATUSES.includes(req.query.status) ? req.query.status : undefined;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const { items, meta } = await leadService.listLeads(req.auth.userId, { status, page, limit });
  return ok(res, { message: 'Enquiries', data: items, meta });
});

export const updateLead = asyncHandler(async (req, res) => {
  const data = await leadService.updateLead(req.auth.userId, req.params.id, req.body);
  return ok(res, { message: 'Enquiry updated', data });
});

export const exportLeads = asyncHandler(async (req, res) => {
  const csv = await leadService.exportLeadsCsv(req.auth.userId);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="enquiries.csv"');
  res.send(`﻿${csv}`); // BOM so Excel reads UTF-8 names correctly
});
