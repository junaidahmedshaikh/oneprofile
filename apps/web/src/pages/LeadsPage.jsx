import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Download, Inbox, Mail, Phone, MessageSquare } from "lucide-react";
import clsx from "clsx";
import { leadApi } from "../lib/leadApi";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { Alert } from "../components/ui/Alert";

const STATUSES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
];
const PAGE_SIZE = 20;

export function LeadsPage() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [exportError, setExportError] = useState("");

  const query = useQuery({
    queryKey: ["leads", status, page],
    queryFn: async () => (await leadApi.list({ status: status || undefined, page, limit: PAGE_SIZE })).data,
    placeholderData: (previous) => previous,
  });
  const leads = query.data?.data || [];
  const meta = query.data?.meta || { total: 0, counts: {} };
  const totalAll = Object.values(meta.counts || {}).reduce((a, b) => a + b, 0);
  const pages = Math.max(1, Math.ceil(meta.total / PAGE_SIZE));

  const handleExport = async () => {
    setExportError("");
    try {
      const res = await leadApi.exportCsv();
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "enquiries.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setExportError("Couldn't export enquiries. Please try again.");
    }
  };

  const filters = [{ value: "", label: "All", count: totalAll }, ...STATUSES.map((s) => ({ ...s, count: meta.counts?.[s.value] || 0 }))];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2.5xl sm:text-3xl font-bold tracking-tight text-[#121814]">Enquiries</h1>
          <p className="text-xs sm:text-sm text-[#576159] mt-1">Messages visitors sent from your public profile.</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport} disabled={!totalAll}>
          <Download className="w-4 h-4" /> Export CSV
        </Button>
      </div>

      {exportError ? <Alert variant="error">{exportError}</Alert> : null}

      <div role="tablist" aria-label="Filter by status" className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.value || "all"}
            role="tab"
            aria-selected={status === f.value}
            onClick={() => {
              setStatus(f.value);
              setPage(1);
            }}
            className={clsx(
              "h-9 px-3.5 rounded-xl text-xs font-semibold border transition-colors",
              status === f.value
                ? "bg-[#163300] text-white border-[#163300]"
                : "bg-white text-[#576159] border-black/[0.08] hover:text-[#121814]",
            )}
          >
            {f.label} <span className="opacity-70">({f.count})</span>
          </button>
        ))}
      </div>

      {query.isLoading ? (
        <div className="py-16 grid place-items-center">
          <Spinner />
        </div>
      ) : query.isError ? (
        <Alert variant="error">{query.error?.response?.data?.message || "Couldn't load enquiries."}</Alert>
      ) : leads.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-black/[0.12] bg-white/60 p-10 text-center space-y-2">
          <Inbox className="w-8 h-8 mx-auto text-[#879289]" />
          <p className="text-sm font-semibold text-[#121814]">{status ? "No enquiries with this status" : "No enquiries yet"}</p>
          <p className="text-xs text-[#576159]">Share your profile link or QR code; enquiries will appear here and in your email.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {leads.map((lead) => (
            <LeadItem key={lead._id} lead={lead} />
          ))}
        </ul>
      )}

      {pages > 1 ? (
        <div className="flex items-center justify-between text-xs text-[#576159]">
          <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span>
            Page {page} of {pages}
          </span>
          <Button variant="ghost" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function LeadItem({ lead }) {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState(lead.notes || "");
  const mutation = useMutation({
    mutationFn: (changes) => leadApi.update(lead._id, changes),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["leads"] }),
  });
  const wa = lead.phone?.replace(/[^0-9]/g, "");

  return (
    <li className="rounded-2xl border border-black/[0.07] bg-white p-5 space-y-3 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#121814]">{lead.name}</p>
          <p className="text-xs text-[#879289]">
            {new Date(lead.createdAt).toLocaleString()}
            {lead.subject ? ` · About ${lead.subject}` : ""}
          </p>
        </div>
        <label className="text-xs text-[#576159] flex items-center gap-2">
          Status
          <select
            value={lead.status}
            onChange={(e) => mutation.mutate({ status: e.target.value })}
            className="h-8 rounded-lg border border-black/[0.1] bg-white px-2 text-xs text-[#121814]"
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {lead.message ? <p className="text-sm text-[#2B342D] whitespace-pre-wrap break-words">{lead.message}</p> : null}

      <div className="flex flex-wrap gap-2">
        {lead.email ? (
          <a href={`mailto:${lead.email}`} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-black/[0.08] text-xs font-semibold text-[#121814]">
            <Mail className="w-3.5 h-3.5" /> {lead.email}
          </a>
        ) : null}
        {lead.phone ? (
          <a href={`tel:${lead.phone.replace(/[\s()-]/g, "")}`} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-black/[0.08] text-xs font-semibold text-[#121814]">
            <Phone className="w-3.5 h-3.5" /> {lead.phone}
          </a>
        ) : null}
        {wa && wa.length >= 7 ? (
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#F6F5EE] text-xs font-semibold text-[#163300]">
            <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
          </a>
        ) : null}
      </div>

      <div className="flex gap-2 items-start">
        <textarea
          aria-label={`Notes for ${lead.name}`}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          maxLength={5000}
          placeholder="Private notes"
          className="flex-1 rounded-xl border border-black/[0.1] px-3 py-2 text-xs text-[#121814] placeholder:text-[#879289]"
        />
        <Button size="sm" variant="secondary" disabled={notes === (lead.notes || "")} loading={mutation.isPending} onClick={() => mutation.mutate({ notes })}>
          Save
        </Button>
      </div>
      {mutation.isError ? <p role="alert" className="text-xs text-red-600">Couldn't save. Please try again.</p> : null}
    </li>
  );
}
