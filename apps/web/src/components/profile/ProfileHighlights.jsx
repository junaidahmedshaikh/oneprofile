import { GraduationCap, FolderGit2, Trophy, ExternalLink } from "lucide-react";
import { safeHref } from "../../lib/safeHref";
import { trackProfileEvent } from "../../lib/leadApi";

// Projects, education and achievements in the Modern template's card style.
// Renders nothing when the profile has none of them.
export function ProfileHighlights({ profile }) {
  const projects = profile.projects || [];
  const education = profile.education || [];
  const achievements = profile.achievements || [];
  if (!projects.length && !education.length && !achievements.length) return null;

  const card = "bg-white border border-[#E5E7EB] rounded-[28px] p-6 sm:p-8 shadow-[0_4px_20px_rgba(0,0,0,0.02)] space-y-5";
  const eyebrow = "text-3xs uppercase tracking-[0.25em] text-[#6B7280] font-bold block";

  return (
    <>
      {projects.length ? (
        <section className={card} aria-labelledby="projects-heading">
          <div className="space-y-1">
            <span className={eyebrow}>PORTFOLIO</span>
            <h2 id="projects-heading" className="text-lg sm:text-xl font-bold text-[#111827]">Projects</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {projects.map((p, i) => {
              const href = safeHref(p.url);
              return (
                <div key={p._id || i} className="p-4 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
                      <FolderGit2 className="w-4 h-4 text-[#2563EB] shrink-0" />
                      {p.title}
                    </h3>
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${p.title}`}
                        onClick={() => trackProfileEvent(profile.slug, "link_clicked", p.title)}
                        className="text-[#2563EB] hover:text-[#111827] shrink-0"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    ) : null}
                  </div>
                  {p.description ? <p className="text-xs text-[#6B7280] leading-relaxed whitespace-pre-wrap">{p.description}</p> : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {education.length ? (
        <section className={card} aria-labelledby="education-heading">
          <div className="space-y-1">
            <span className={eyebrow}>LEARNING</span>
            <h2 id="education-heading" className="text-lg sm:text-xl font-bold text-[#111827]">Education</h2>
          </div>
          <ul className="space-y-3">
            {education.map((e, i) => (
              <li key={e._id || i} className="flex gap-3">
                <GraduationCap className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#111827]">{e.institution}</p>
                  <p className="text-xs text-[#6B7280]">
                    {[e.degree, e.field].filter(Boolean).join(", ")}
                    {e.startYear || e.endYear ? ` · ${[e.startYear, e.endYear].filter(Boolean).join(" – ")}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {achievements.length ? (
        <section className={card} aria-labelledby="achievements-heading">
          <div className="space-y-1">
            <span className={eyebrow}>RECOGNITION</span>
            <h2 id="achievements-heading" className="text-lg sm:text-xl font-bold text-[#111827]">Achievements</h2>
          </div>
          <ul className="space-y-2">
            {achievements.map((a, i) => (
              <li key={i} className="flex gap-2.5 text-sm text-[#374151]">
                <Trophy className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>{a}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
