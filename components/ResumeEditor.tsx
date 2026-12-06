import { useId, useState } from 'react';
import { FolderGit2, Plus, Trash2 } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';
import type { ResumeExperience, ResumeProject, StructuredResume } from '@/lib/resume-types';

const inputClass = 'w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200';
const compactInputClass = 'px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white';

/**
 * Campo de lista editável como texto livre (um item por linha ou por vírgula).
 * Mantém o texto bruto localmente para que o usuário consiga digitar Enter, vírgula
 * ou espaço no fim sem que o parse imediato apague o que acabou de digitar.
 */
function ListField({
  value,
  onChange,
  separator,
  rows,
  multiline,
  className,
  label,
}: {
  value: string[];
  onChange: (items: string[]) => void;
  separator: '\n' | ',';
  rows?: number;
  multiline?: boolean;
  className: string;
  label: string;
}) {
  const [raw, setRaw] = useState(() => value.join(separator === ',' ? ', ' : '\n'));

  const handle = (text: string) => {
    setRaw(text);
    onChange(
      text
        .split(separator)
        .map((item) => item.replace(/^[•\-]\s*/, '').trim())
        .filter(Boolean)
    );
  };

  return multiline ? (
    <textarea aria-label={label} rows={rows} value={raw} onChange={(e) => handle(e.target.value)} className={className} />
  ) : (
    <input aria-label={label} type="text" value={raw} onChange={(e) => handle(e.target.value)} className={className} />
  );
}

function Field({
  label,
  value,
  onChange,
  textarea,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  textarea?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-slate-700 mb-1.5">
        {label}
      </label>
      {textarea ? (
        <textarea id={id} rows={4} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      ) : (
        <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      )}
    </div>
  );
}

interface ResumeEditorProps {
  resume: StructuredResume;
  onChange: (resume: StructuredResume) => void;
  onDone: () => void;
}

export function ResumeEditor({ resume, onChange, onDone }: ResumeEditorProps) {
  const { m } = useI18n();
  const t = m.editor;
  const projects = resume.projects ?? [];

  const update = <K extends keyof StructuredResume>(field: K, value: StructuredResume[K]) =>
    onChange({ ...resume, [field]: value });

  const updateExperience = (index: number, patch: Partial<ResumeExperience>) =>
    update(
      'experience',
      resume.experience.map((exp, i) => (i === index ? { ...exp, ...patch } : exp))
    );

  const updateProject = (index: number, patch: Partial<ResumeProject>) =>
    update(
      'projects',
      projects.map((proj, i) => (i === index ? { ...proj, ...patch } : proj))
    );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-sm print:hidden">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="text-base font-bold text-slate-900">{t.heading}</h2>
        <button
          type="button"
          onClick={onDone}
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
        >
          {t.viewSheet}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label={t.fullName} value={resume.fullName} onChange={(v) => update('fullName', v)} />
        <Field label={t.title} value={resume.title} onChange={(v) => update('title', v)} />
      </div>

      <Field label={t.contact} value={resume.contact} onChange={(v) => update('contact', v)} />
      <Field label={t.summary} value={resume.summary} onChange={(v) => update('summary', v)} textarea />

      <div>
        <span className="block text-sm font-semibold text-slate-700 mb-1.5">
          {t.skills}
        </span>
        <ListField
          label={t.skills}
          value={resume.skills}
          separator=","
          onChange={(items) => update('skills', items)}
          className={inputClass}
        />
      </div>

      <div className="pt-4 border-t border-slate-200 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">{t.experiences}</h3>
        {resume.experience.map((exp, idx) => (
          <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                aria-label={t.role}
                value={exp.role}
                placeholder={t.role}
                onChange={(e) => updateExperience(idx, { role: e.target.value })}
                className={`${compactInputClass} font-semibold`}
              />
              <input
                type="text"
                aria-label={t.company}
                value={exp.company}
                placeholder={t.company}
                onChange={(e) => updateExperience(idx, { company: e.target.value })}
                className={compactInputClass}
              />
              <input
                type="text"
                aria-label={t.period}
                value={exp.period}
                placeholder={t.period}
                onChange={(e) => updateExperience(idx, { period: e.target.value })}
                className={compactInputClass}
              />
            </div>
            <ListField
              label={t.bulletsOf(exp.role || String(idx + 1))}
              value={exp.bullets}
              separator={'\n'}
              multiline
              rows={Math.max(3, exp.bullets.length + 1)}
              onChange={(items) => updateExperience(idx, { bullets: items })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white leading-relaxed"
            />
          </div>
        ))}
      </div>

      <div className="pt-4 border-t border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <FolderGit2 className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            {t.projects}
          </h3>
          <button
            type="button"
            onClick={() =>
              update('projects', [...projects, { name: t.newProject, stack: '', url: '', description: '' }])
            }
            className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            {t.addProject}
          </button>
        </div>

        {projects.map((proj, idx) => (
          <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                aria-label={t.projectName}
                value={proj.name}
                placeholder={t.projectName}
                onChange={(e) => updateProject(idx, { name: e.target.value })}
                className={`flex-1 ${compactInputClass} font-semibold`}
              />
              <button
                type="button"
                onClick={() => update('projects', projects.filter((_, i) => i !== idx))}
                aria-label={t.removeProject(proj.name)}
                title={t.removeProject(proj.name)}
                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                aria-label={t.stack}
                value={proj.stack}
                placeholder={t.stack}
                onChange={(e) => updateProject(idx, { stack: e.target.value })}
                className={compactInputClass}
              />
              <input
                type="text"
                aria-label={t.link}
                value={proj.url || ''}
                placeholder={t.link}
                onChange={(e) => updateProject(idx, { url: e.target.value })}
                className={compactInputClass}
              />
            </div>
            <textarea
              rows={2}
              aria-label={t.description}
              value={proj.description}
              placeholder={t.description}
              onChange={(e) => updateProject(idx, { description: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
