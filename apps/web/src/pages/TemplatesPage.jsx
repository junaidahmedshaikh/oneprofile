import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Eye, ExternalLink, X } from "lucide-react";
import clsx from "clsx";
import { profileApi } from "../lib/profileApi";
import { PROFILE_TEMPLATES, templateOf } from "../lib/profileTemplates";
import { ProfileTemplateView } from "../components/profile/ProfileTemplateView";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { Alert } from "../components/ui/Alert";

const PREVIEW_WIDTH = 1200; // render at desktop width, then scale down into the card
const PREVIEW_SCALE = 0.3;

// Pick how the public profile looks. Content is shared, so switching never changes it.
export function TemplatesPage() {
  const queryClient = useQueryClient();
  const [previewing, setPreviewing] = useState(null);

  const { data: profile, isLoading, isError, error } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: async () => (await profileApi.me()).data.data,
  });
  const active = templateOf(profile);

  const choose = useMutation({
    mutationFn: (template) => profileApi.save({ template }),
    onSuccess: (res) => {
      queryClient.setQueryData(["profile", "me"], res.data.data);
      queryClient.invalidateQueries({ queryKey: ["profile", "public"] });
      setPreviewing(null);
    },
  });

  if (isLoading) {
    return (
      <div className="py-24 grid place-items-center">
        <Spinner />
      </div>
    );
  }
  if (isError) return <Alert variant="error">{error?.response?.data?.message || "Couldn't load your profile."}</Alert>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#121814]">Profile template</h1>
          <p className="text-xs sm:text-sm text-[#576159] mt-1">
            Choose how your public profile looks. Your content stays the same, and so does your link.
          </p>
        </div>
        {profile?.slug ? (
          <a
            href={`/p/${profile.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#163300] hover:underline"
          >
            View live page <ExternalLink className="w-3.5 h-3.5" />
          </a>
        ) : null}
      </div>

      {choose.isError ? (
        <Alert variant="error">{choose.error?.response?.data?.message || "Couldn't switch template. Please try again."}</Alert>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        {PROFILE_TEMPLATES.map((t) => {
          const isActive = t.id === active;
          return (
            <article
              key={t.id}
              className={clsx(
                "rounded-3xl border bg-white overflow-hidden shadow-xs flex flex-col",
                isActive ? "border-[#163300] ring-2 ring-[#9FE870]" : "border-black/[0.08]",
              )}
            >
              <button
                type="button"
                onClick={() => setPreviewing(t.id)}
                className="relative block h-72 overflow-hidden bg-[#FAFAF7] text-left group"
                aria-label={`Preview ${t.name} full size`}
              >
                <TemplateThumbnail profile={profile} template={t.id} />
                <span className="absolute inset-0 grid place-items-center bg-black/0 group-hover:bg-black/30 transition-colors">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#121814]">
                    <Eye className="w-3.5 h-3.5" /> Full preview
                  </span>
                </span>
              </button>
              <div className="p-5 space-y-3 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base font-bold text-[#121814]">{t.name}</h2>
                  {isActive ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#163300] px-2.5 py-0.5 text-3xs font-bold uppercase tracking-wider text-[#9FE870]">
                      <Check className="w-3 h-3" /> Current
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-[#576159] flex-1">{t.description}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPreviewing(t.id)}>
                    <Eye className="w-4 h-4" /> Preview
                  </Button>
                  <Button
                    size="sm"
                    disabled={isActive}
                    loading={choose.isPending && choose.variables === t.id}
                    onClick={() => choose.mutate(t.id)}
                  >
                    {isActive ? "In use" : "Use this template"}
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {previewing ? (
        <FullPreview
          profile={profile}
          template={PROFILE_TEMPLATES.find((t) => t.id === previewing)}
          isActive={previewing === active}
          saving={choose.isPending}
          onUse={() => choose.mutate(previewing)}
          onClose={() => setPreviewing(null)}
        />
      ) : null}
    </div>
  );
}

// The user's real profile at desktop width, scaled down; not interactive.
function TemplateThumbnail({ profile, template }) {
  return (
    <div
      aria-hidden="true"
      inert=""
      className="pointer-events-none origin-top-left p-8 bg-[#FAFAF7]"
      style={{ width: PREVIEW_WIDTH, transform: `scale(${PREVIEW_SCALE})` }}
    >
      <ProfileTemplateView profile={profile} template={template} />
    </div>
  );
}

function FullPreview({ profile, template, isActive, saving, onUse, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label={`${template.name} preview`} className="fixed inset-0 z-50 flex flex-col bg-[#FAFAF7]">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-8 py-3 border-b border-black/[0.08] bg-white">
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#121814] truncate">{template.name}</p>
          <p className="text-3xs text-[#576159]">Preview with your profile. Links and buttons are disabled here.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button size="sm" disabled={isActive} loading={saving} onClick={onUse}>
            {isActive ? "In use" : "Use this template"}
          </Button>
          <Button size="sm" variant="ghost" onClick={onClose} aria-label="Close preview">
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        <div inert="" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <ProfileTemplateView profile={profile} template={template.id} />
        </div>
      </div>
    </div>
  );
}
