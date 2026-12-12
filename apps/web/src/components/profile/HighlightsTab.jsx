import { useState } from "react";
import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";
import { Button } from "../ui/Button";

const box = "p-5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-4";
const label = "text-xs font-bold uppercase tracking-wider text-[#163300]";
const item = "flex justify-between items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200/90 text-xs shadow-xs";
const removeBtn =
  "h-8 w-8 shrink-0 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-bold transition-colors";

// Projects, education and achievements: shown by both profile templates.
export function HighlightsTab({ form }) {
  const { watch, setValue } = form;
  const projects = watch("projects") || [];
  const education = watch("education") || [];
  const achievements = watch("achievements") || [];

  const [project, setProject] = useState({ title: "", description: "", url: "" });
  const [school, setSchool] = useState({ institution: "", degree: "", field: "", startYear: "", endYear: "" });
  const [achievement, setAchievement] = useState("");

  const update = (key, list) => setValue(key, list, { shouldDirty: true });
  const without = (list, idx) => list.filter((_, i) => i !== idx);

  return (
    <div className="space-y-10 animate-fadeUp">
      <section className="space-y-4">
        <div className="space-y-1">
          <h3 className="font-parafina text-lg font-bold text-slate-900 tracking-tight">Projects</h3>
          <p className="text-xs text-slate-500 font-medium">Work you want visitors to see, with an optional link.</p>
        </div>
        <div className={box}>
          <span className={label}>Add project</span>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Project name *" value={project.title} onChange={(e) => setProject({ ...project, title: e.target.value })} placeholder="E.g., Payments ledger" />
            <Input label="Link" value={project.url} onChange={(e) => setProject({ ...project, url: e.target.value })} placeholder="github.com/you/project" />
          </div>
          <Textarea label="Description" value={project.description} onChange={(e) => setProject({ ...project, description: e.target.value })} placeholder="What it is and your part in it" />
          <Button
            type="button"
            variant="outline"
            className="text-xs font-bold w-full"
            disabled={!project.title.trim()}
            onClick={() => {
              update("projects", [...projects, project]);
              setProject({ title: "", description: "", url: "" });
            }}
          >
            + Add project
          </Button>
        </div>
        {projects.map((p, idx) => (
          <div key={p._id || idx} className={item}>
            <div className="min-w-0">
              <span className="font-bold text-slate-900 block text-sm truncate">{p.title}</span>
              {p.url ? <span className="text-xs text-slate-500 block truncate">{p.url}</span> : null}
            </div>
            <button type="button" aria-label={`Remove ${p.title}`} onClick={() => update("projects", without(projects, idx))} className={removeBtn}>
              ✕
            </button>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <h3 className="font-parafina text-lg font-bold text-slate-900 tracking-tight">Education</h3>
          <p className="text-xs text-slate-500 font-medium">Degrees, diplomas and courses.</p>
        </div>
        <div className={box}>
          <span className={label}>Add education</span>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Institution *" value={school.institution} onChange={(e) => setSchool({ ...school, institution: e.target.value })} placeholder="E.g., IIT Bombay" />
            <Input label="Degree" value={school.degree} onChange={(e) => setSchool({ ...school, degree: e.target.value })} placeholder="E.g., B.Tech" />
            <Input label="Field of study" value={school.field} onChange={(e) => setSchool({ ...school, field: e.target.value })} placeholder="E.g., Computer Science" />
            <div className="grid grid-cols-2 gap-3">
              <Input label="From" value={school.startYear} onChange={(e) => setSchool({ ...school, startYear: e.target.value })} placeholder="2016" />
              <Input label="To" value={school.endYear} onChange={(e) => setSchool({ ...school, endYear: e.target.value })} placeholder="2020" />
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            className="text-xs font-bold w-full"
            disabled={!school.institution.trim()}
            onClick={() => {
              update("education", [...education, school]);
              setSchool({ institution: "", degree: "", field: "", startYear: "", endYear: "" });
            }}
          >
            + Add education
          </Button>
        </div>
        {education.map((e, idx) => (
          <div key={e._id || idx} className={item}>
            <div className="min-w-0">
              <span className="font-bold text-slate-900 block text-sm truncate">{e.institution}</span>
              <span className="text-xs text-slate-500 block">
                {[e.degree, e.field].filter(Boolean).join(", ")} {[e.startYear, e.endYear].filter(Boolean).join(" – ")}
              </span>
            </div>
            <button type="button" aria-label={`Remove ${e.institution}`} onClick={() => update("education", without(education, idx))} className={removeBtn}>
              ✕
            </button>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <h3 className="font-parafina text-lg font-bold text-slate-900 tracking-tight">Achievements</h3>
          <p className="text-xs text-slate-500 font-medium">Awards, talks, publications and milestones. One per line item.</p>
        </div>
        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <Input
              label="Achievement"
              value={achievement}
              maxLength={300}
              onChange={(e) => setAchievement(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && achievement.trim()) {
                  e.preventDefault();
                  update("achievements", [...achievements, achievement.trim()]);
                  setAchievement("");
                }
              }}
              placeholder="E.g., Speaker at GopherCon India 2025"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={!achievement.trim()}
            onClick={() => {
              update("achievements", [...achievements, achievement.trim()]);
              setAchievement("");
            }}
          >
            Add
          </Button>
        </div>
        {achievements.map((a, idx) => (
          <div key={idx} className={item}>
            <span className="text-sm text-slate-900">{a}</span>
            <button type="button" aria-label={`Remove ${a}`} onClick={() => update("achievements", without(achievements, idx))} className={removeBtn}>
              ✕
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
