import { Briefcase, GraduationCap, MapPin, Clock, Award, Trophy, FolderGit2, ExternalLink, Building2, Globe } from "lucide-react";
import { safeHref } from "../../lib/safeHref";
import { trackProfileEvent } from "../../lib/leadApi";
import { formatINR } from "../../lib/formatCurrency";
import { parseCustomLink, renderCustomLinkIcon } from "../../lib/customLinkHelper";
import { getOperatingStatus } from "./BusinessPublicProfile";

// Template 2, "Executive Professional": dark header band, serif headings, two-column document layout.
// Same profile data as the Modern template; only the presentation differs.
const GOLD = "#B8955A";
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

function Section({ title, icon: Icon, children, id }) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <div className="flex items-center gap-3">
        {Icon ? <Icon className="w-4 h-4 shrink-0" style={{ color: GOLD }} /> : null}
        <h2 id={id} className="font-serif text-2xl text-[#0B1220] tracking-tight">
          {title}
        </h2>
        <span className="flex-1 h-px bg-[#0B1220]/10" />
      </div>
      {children}
    </section>
  );
}

function SideBlock({ title, children }) {
  return (
    <div className="space-y-3">
      <h3 className="text-3xs uppercase tracking-[0.25em] font-bold" style={{ color: GOLD }}>
        {title}
      </h3>
      {children}
    </div>
  );
}

const Tag = ({ children }) => (
  <span className="inline-block px-2.5 py-1 rounded-md border border-[#0B1220]/10 bg-white text-xs text-[#1F2937]">{children}</span>
);

export function ExecutiveProfile({ profile, contactSection }) {
  const isProfessional = profile.profileType === "professional";
  const name = isProfessional ? profile.title || profile.companyName : profile.companyName || profile.title;
  const role = isProfessional
    ? [profile.designation, profile.practiceName || profile.companyName].filter(Boolean).join(" · ")
    : profile.headline || profile.tagline;
  const summary = profile.bio || profile.description;
  const image = profile.avatarUrl || profile.logoUrl;
  const initials = (name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const place = [profile.location?.city, profile.location?.country].filter(Boolean).join(", ");
  const status = getOperatingStatus(profile.workingHours);
  const hasHours = DAYS.some((d) => profile.workingHours?.[d]?.enabled);

  const experience = profile.experience || [];
  const projects = profile.projects || [];
  const education = profile.education || [];
  const achievements = profile.achievements || [];
  const services = profile.services || [];
  const products = profile.products || [];
  const skills = profile.skills || [];
  const certifications = profile.certifications || [];
  const languages = profile.languages || [];
  const socials = Object.entries(profile.socialLinks || {}).filter(([k, v]) => k !== "customLinks" && v);
  const customLinks = profile.socialLinks?.customLinks || [];

  const facts = [
    profile.yearsOfExperience ? [`${profile.yearsOfExperience}+`, "Years of experience"] : null,
    profile.foundedYear ? [profile.foundedYear, "Founded"] : null,
    profile.teamSize ? [profile.teamSize, "Team size"] : null,
    profile.industry ? [profile.industry, "Industry"] : null,
  ].filter(Boolean);

  return (
    <div className="font-sans text-[#1F2937]">
      {/* Header band */}
      <header className="relative overflow-hidden rounded-[28px] bg-[#0B1220] text-white">
        {profile.coverImageUrl ? (
          <img src={profile.coverImageUrl} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20" />
        ) : null}
        <div className="absolute inset-x-0 bottom-0 h-1" style={{ background: GOLD }} />
        <div className="relative px-6 py-10 sm:px-12 sm:py-14 flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-10">
          {image ? (
            <img src={image} alt={name} className="h-28 w-28 sm:h-36 sm:w-36 rounded-full object-cover ring-2 shrink-0" style={{ "--tw-ring-color": GOLD }} />
          ) : (
            <div className="h-28 w-28 sm:h-36 sm:w-36 rounded-full ring-2 grid place-items-center font-serif text-4xl shrink-0" style={{ "--tw-ring-color": GOLD, color: GOLD }}>
              {initials}
            </div>
          )}
          <div className="space-y-3 min-w-0">
            <h1 className="font-serif text-4xl sm:text-5xl leading-tight tracking-tight break-words">{name}</h1>
            {role ? <p className="text-sm sm:text-base text-white/80">{role}</p> : null}
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/70">
              {place ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" style={{ color: GOLD }} /> {place}
                </span>
              ) : null}
              {status ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" style={{ color: GOLD }} /> {status.text}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      {facts.length ? (
        <dl className="mt-6 grid grid-cols-2 sm:grid-cols-4 rounded-2xl border border-[#0B1220]/10 bg-white divide-x divide-[#0B1220]/10">
          {facts.map(([value, label]) => (
            <div key={label} className="px-5 py-4">
              <dd className="font-serif text-2xl text-[#0B1220] truncate">{value}</dd>
              <dt className="text-3xs uppercase tracking-[0.2em] text-[#6B7280] font-bold mt-1">{label}</dt>
            </div>
          ))}
        </dl>
      ) : null}

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Main column */}
        <main className="lg:col-span-8 space-y-12">
          {summary ? (
            <Section title={isProfessional ? "Professional Summary" : "About"} id="exec-summary">
              <p className="text-[15px] leading-7 text-[#374151] whitespace-pre-wrap">{summary}</p>
            </Section>
          ) : null}

          {achievements.length ? (
            <Section title="Career Highlights" icon={Trophy} id="exec-highlights">
              <ul className="grid gap-3 sm:grid-cols-2">
                {achievements.map((a, i) => (
                  <li key={i} className="p-4 rounded-xl bg-[#F8F6F1] border-l-2 text-sm text-[#1F2937]" style={{ borderColor: GOLD }}>
                    {a}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {experience.length ? (
            <Section title="Employment History" icon={Briefcase} id="exec-experience">
              <ol className="space-y-6">
                {experience.map((e, i) => (
                  <li key={e._id || i} className="grid sm:grid-cols-[140px_1fr] gap-1 sm:gap-6">
                    <p className="text-xs font-semibold text-[#6B7280] sm:pt-1">
                      {[e.startDate, e.current ? "Present" : e.endDate].filter(Boolean).join(" – ")}
                    </p>
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-[#0B1220]">{e.title}</h3>
                      <p className="text-sm" style={{ color: GOLD }}>
                        {[e.company, e.location].filter(Boolean).join(" · ")}
                      </p>
                      {e.description ? <p className="text-sm leading-6 text-[#4B5563] whitespace-pre-wrap pt-1">{e.description}</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </Section>
          ) : null}

          {services.length ? (
            <Section title="Services" icon={Building2} id="exec-services">
              <ul className="divide-y divide-[#0B1220]/10 border-y border-[#0B1220]/10">
                {services.map((s, i) => (
                  <li key={s._id || i} className="py-4 flex justify-between gap-6">
                    <div>
                      <h3 className="text-sm font-bold text-[#0B1220]">{s.title}</h3>
                      {s.description ? <p className="text-sm text-[#4B5563] mt-1">{s.description}</p> : null}
                    </div>
                    {s.price ? <span className="text-sm font-semibold text-[#0B1220] shrink-0">{formatINR(s.price)}</span> : null}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {products.length ? (
            <Section title="Products" id="exec-products">
              <div className="grid gap-4 sm:grid-cols-2">
                {products.map((p, i) => (
                  <div key={p._id || i} className="rounded-xl border border-[#0B1220]/10 bg-white overflow-hidden">
                    {p.imageUrl ? <img src={p.imageUrl} alt={p.title} className="w-full h-40 object-cover" /> : null}
                    <div className="p-4 space-y-1">
                      <div className="flex justify-between gap-3">
                        <h3 className="text-sm font-bold text-[#0B1220]">{p.title}</h3>
                        {p.price ? <span className="text-sm font-semibold shrink-0">{formatINR(p.price)}</span> : null}
                      </div>
                      {p.description ? <p className="text-xs text-[#4B5563]">{p.description}</p> : null}
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          ) : null}

          {projects.length ? (
            <Section title="Projects & Accomplishments" icon={FolderGit2} id="exec-projects">
              <ul className="space-y-4">
                {projects.map((p, i) => {
                  const href = safeHref(p.url);
                  return (
                    <li key={p._id || i} className="space-y-1">
                      <h3 className="text-base font-bold text-[#0B1220] flex items-center gap-2">
                        {p.title}
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open ${p.title}`}
                            onClick={() => trackProfileEvent(profile.slug, "link_clicked", p.title)}
                          >
                            <ExternalLink className="w-3.5 h-3.5" style={{ color: GOLD }} />
                          </a>
                        ) : null}
                      </h3>
                      {p.description ? <p className="text-sm leading-6 text-[#4B5563] whitespace-pre-wrap">{p.description}</p> : null}
                    </li>
                  );
                })}
              </ul>
            </Section>
          ) : null}

          {education.length ? (
            <Section title="Education" icon={GraduationCap} id="exec-education">
              <ul className="space-y-4">
                {education.map((e, i) => (
                  <li key={e._id || i} className="grid sm:grid-cols-[140px_1fr] gap-1 sm:gap-6">
                    <p className="text-xs font-semibold text-[#6B7280] sm:pt-1">{[e.startYear, e.endYear].filter(Boolean).join(" – ")}</p>
                    <div>
                      <h3 className="text-base font-bold text-[#0B1220]">{e.institution}</h3>
                      <p className="text-sm text-[#4B5563]">{[e.degree, e.field].filter(Boolean).join(", ")}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </main>

        {/* Sidebar */}
        <aside className="lg:col-span-4 space-y-8 lg:sticky lg:top-6">
          {contactSection}

          {skills.length || certifications.length || languages.length ? (
            <div className="rounded-2xl border border-[#0B1220]/10 bg-[#F8F6F1] p-6 space-y-6">
              {skills.length ? (
                <SideBlock title="Expertise">
                  <div className="flex flex-wrap gap-2">{skills.map((s) => <Tag key={s}>{s}</Tag>)}</div>
                </SideBlock>
              ) : null}
              {certifications.length ? (
                <SideBlock title="Certifications">
                  <ul className="space-y-2">
                    {certifications.map((c) => (
                      <li key={c} className="flex gap-2 text-sm text-[#1F2937]">
                        <Award className="w-4 h-4 shrink-0 mt-0.5" style={{ color: GOLD }} /> {c}
                      </li>
                    ))}
                  </ul>
                </SideBlock>
              ) : null}
              {languages.length ? (
                <SideBlock title="Languages">
                  <div className="flex flex-wrap gap-2">{languages.map((l) => <Tag key={l}>{l}</Tag>)}</div>
                </SideBlock>
              ) : null}
            </div>
          ) : null}

          {socials.length || customLinks.length ? (
            <SideBlock title="Links">
              <ul className="space-y-2">
                {socials.map(([key, value]) => (
                  <li key={key}>
                    <a
                      href={safeHref(value)}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => trackProfileEvent(profile.slug, "link_clicked", key.charAt(0).toUpperCase() + key.slice(1))}
                      className="flex items-center gap-2 text-sm text-[#0B1220] hover:underline capitalize"
                    >
                      <Globe className="w-4 h-4" style={{ color: GOLD }} /> {key}
                    </a>
                  </li>
                ))}
                {customLinks.map((link, i) => {
                  const parsed = parseCustomLink(link.title);
                  return (
                    <li key={link._id || i}>
                      <a
                        href={safeHref(link.url)}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => trackProfileEvent(profile.slug, "link_clicked", link.title || link.url)}
                        className="flex items-center gap-2 text-sm text-[#0B1220] hover:underline"
                      >
                        {renderCustomLinkIcon(parsed.icon)} {parsed.title}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </SideBlock>
          ) : null}

          {hasHours ? (
            <SideBlock title="Hours">
              <ul className="text-sm space-y-1">
                {DAYS.map((d) => {
                  const h = profile.workingHours?.[d];
                  return (
                    <li key={d} className="flex justify-between capitalize">
                      <span className="text-[#6B7280]">{d}</span>
                      <span className="text-[#1F2937]">{h?.enabled ? `${h.open} – ${h.close}` : "Closed"}</span>
                    </li>
                  );
                })}
              </ul>
            </SideBlock>
          ) : null}

          {profile.location?.address ? (
            <SideBlock title="Address">
              <p className="text-sm text-[#1F2937] whitespace-pre-wrap">{profile.location.address}</p>
            </SideBlock>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
