import api from './api';

export const leadApi = {
  submit: (slug, payload) => api.post(`/profiles/public/${slug}/leads`, payload),
  list: (params) => api.get('/leads', { params }),
  update: (id, payload) => api.patch(`/leads/${id}`, payload),
  exportCsv: () => api.get('/leads/export', { responseType: 'blob' }),
};

// Visitor analytics: fire-and-forget, never blocks or breaks the page.
export function trackProfileEvent(slug, type, label = '') {
  if (!slug) return;
  api.post(`/profiles/public/${slug}/events`, { type, label: String(label).slice(0, 120) }).catch(() => {});
}
