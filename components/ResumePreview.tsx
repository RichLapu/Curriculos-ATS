import type { ReactNode } from 'react';
import { getSectionLabels } from '@/lib/resume-labels';
import type { Language, StructuredResume } from '@/lib/resume-types';

function Section({ title, children, last }: { title: string; children: ReactNode; last?: boolean }) {
  return (
    <section className={last ? undefined : 'mb-5'}>
      <h2 className="text-sm font-bold uppercase text-slate-950 border-b border-slate-300 pb-1 mb-2.5">
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * Folha A4 em coluna única, sem tabelas, ícones ou colunas laterais:
 * o layout mais seguro para parsers de ATS. É também o que vai para a impressão em PDF.
 */
export function ResumePreview({ resume, language }: { resume: StructuredResume; language: Language }) {
  const labels = getSectionLabels(language);
  const projects = resume.projects ?? [];
  const certifications = resume.certifications ?? [];

  return (
    <article
      id="ats-printable-resume"
      lang={language}
      className="bg-white max-w-[794px] mx-auto shadow-md border border-slate-200 p-8 sm:p-11 text-slate-900"
    >
      <header className="border-b-2 border-slate-900 pb-3.5 mb-5">
        <h1 className="text-2xl font-bold text-slate-950 uppercase">{resume.fullName}</h1>
        <p className="text-base font-semibold text-slate-700 mt-1">{resume.title}</p>
        <p className="text-sm text-slate-600 mt-1.5">{resume.contact}</p>
      </header>

      {resume.summary && (
        <Section title={labels.summary}>
          <p className="text-[14px] leading-relaxed text-slate-800">{resume.summary}</p>
        </Section>
      )}

      {resume.experience.length > 0 && (
        <Section title={labels.experience}>
          <div className="space-y-4">
            {resume.experience.map((exp, index) => (
              <div key={index} className="print-avoid-break">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between">
                  <h3 className="text-[15px] font-bold text-slate-950">
                    {exp.role} <span className="font-normal text-slate-700">| {exp.company}</span>
                  </h3>
                  <span className="text-sm font-semibold text-slate-600">{exp.period}</span>
                </div>
                <ul className="list-disc pl-5 mt-1.5 space-y-1.5">
                  {exp.bullets.map((bullet, bIdx) => (
                    <li key={bIdx} className="text-[14px] leading-snug text-slate-800">
                      {bullet}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>
      )}

      {projects.length > 0 && (
        <Section title={labels.projects}>
          <div className="space-y-3">
            {projects.map((proj, index) => (
              <div key={index} className="print-avoid-break">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <h3 className="text-[14px] font-bold text-slate-950">
                    {proj.name} <span className="font-normal text-slate-700">— {proj.stack}</span>
                  </h3>
                  {proj.url && <span className="text-xs font-medium text-indigo-700">{proj.url}</span>}
                </div>
                <p className="text-[14px] leading-snug text-slate-800 mt-1">{proj.description}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {resume.education.length > 0 && (
        <Section title={labels.education}>
          <div className="space-y-2">
            {resume.education.map((edu, index) => (
              <div
                key={index}
                className="print-avoid-break flex flex-col sm:flex-row sm:items-baseline justify-between"
              >
                <div>
                  <span className="text-[14px] font-bold text-slate-900">{edu.degree}</span>
                  <span className="text-[14px] text-slate-700"> — {edu.institution}</span>
                </div>
                <span className="text-sm text-slate-600">{edu.year}</span>
              </div>
            ))}
          </div>
        </Section>
      )}

      {resume.skills.length > 0 && (
        <Section title={labels.skills} last={certifications.length === 0}>
          <p className="text-[14px] leading-relaxed text-slate-800">{resume.skills.join(' • ')}</p>
        </Section>
      )}

      {certifications.length > 0 && (
        <Section title={labels.certifications} last>
          <ul className="list-disc pl-5 text-[14px] text-slate-800 space-y-1">
            {certifications.map((cert, idx) => (
              <li key={idx}>{cert}</li>
            ))}
          </ul>
        </Section>
      )}
    </article>
  );
}
