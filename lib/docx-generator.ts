import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  BorderStyle,
} from 'docx';
import { StructuredResume } from './ats-scorer';

function createSectionHeading(title: string): Paragraph {
  return new Paragraph({
    children: [
      new TextRun({
        text: title.toUpperCase(),
        bold: true,
        size: 22, // 11pt
        font: 'Arial',
        color: '0F172A',
      }),
    ],
    spacing: { before: 220, after: 100 },
    border: {
      bottom: {
        color: 'CBD5E1',
        space: 4,
        style: BorderStyle.SINGLE,
        size: 6,
      },
    },
  });
}

export async function downloadResumeDocx(
  resume: StructuredResume,
  language: 'pt-BR' | 'en-US' = 'pt-BR'
): Promise<void> {
  const labels =
    language === 'en-US'
      ? {
          summary: 'Professional Summary',
          experience: 'Work Experience',
          projects: 'Key Projects',
          education: 'Education',
          skills: 'Technical Skills & Tools',
          certifications: 'Certifications',
        }
      : {
          summary: 'Resumo Profissional',
          experience: 'Experiência Profissional',
          projects: 'Projetos Relevantes',
          education: 'Formação Acadêmica',
          skills: 'Competências Técnicas & Ferramentas',
          certifications: 'Certificações e Cursos',
        };

  const children: Paragraph[] = [
    // Nome Completo
    new Paragraph({
      children: [
        new TextRun({
          text: resume.fullName.toUpperCase(),
          bold: true,
          size: 32, // 16pt
          font: 'Arial',
          color: '020617',
        }),
      ],
      spacing: { after: 40 },
    }),

    // Título Profissional
    new Paragraph({
      children: [
        new TextRun({
          text: resume.title,
          bold: true,
          size: 22, // 11pt
          font: 'Arial',
          color: '334155',
        }),
      ],
      spacing: { after: 60 },
    }),

    // Contato
    new Paragraph({
      children: [
        new TextRun({
          text: resume.contact,
          size: 20, // 10pt
          font: 'Arial',
          color: '475569',
        }),
      ],
      spacing: { after: 160 },
      border: {
        bottom: {
          color: '0F172A',
          space: 8,
          style: BorderStyle.SINGLE,
          size: 12,
        },
      },
    }),
  ];

  // Resumo Profissional
  if (resume.summary) {
    children.push(
      createSectionHeading(labels.summary),
      new Paragraph({
        children: [
          new TextRun({
            text: resume.summary,
            size: 21, // 10.5pt
            font: 'Arial',
            color: '1E293B',
          }),
        ],
        spacing: { after: 120, line: 276 },
      })
    );
  }

  // Experiência Profissional
  if (resume.experience && resume.experience.length > 0) {
    children.push(createSectionHeading(labels.experience));

    for (const exp of resume.experience) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: exp.role,
              bold: true,
              size: 22,
              font: 'Arial',
              color: '020617',
            }),
            new TextRun({
              text: ` | ${exp.company}`,
              size: 21,
              font: 'Arial',
              color: '334155',
            }),
            new TextRun({
              text: `   (${exp.period})`,
              bold: true,
              size: 20,
              font: 'Arial',
              color: '475569',
            }),
          ],
          spacing: { before: 120, after: 60 },
          keepNext: true,
        })
      );

      for (const bullet of exp.bullets || []) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: bullet,
                size: 21,
                font: 'Arial',
                color: '1E293B',
              }),
            ],
            bullet: { level: 0 },
            spacing: { after: 40, line: 264 },
          })
        );
      }
    }
  }

  // Projetos Relevantes
  if (resume.projects && resume.projects.length > 0) {
    children.push(createSectionHeading(labels.projects));

    for (const proj of resume.projects) {
      const titleRuns: TextRun[] = [
        new TextRun({
          text: proj.name,
          bold: true,
          size: 21,
          font: 'Arial',
          color: '020617',
        }),
        new TextRun({
          text: ` — ${proj.stack}`,
          size: 20,
          font: 'Arial',
          color: '334155',
        }),
      ];

      if (proj.url) {
        titleRuns.push(
          new TextRun({
            text: ` | ${proj.url}`,
            size: 20,
            font: 'Arial',
            color: '4F46E5',
          })
        );
      }

      children.push(
        new Paragraph({
          children: titleRuns,
          spacing: { before: 100, after: 30 },
          keepNext: true,
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: proj.description,
              size: 21,
              font: 'Arial',
              color: '1E293B',
            }),
          ],
          spacing: { after: 80, line: 264 },
        })
      );
    }
  }

  // Formação Acadêmica
  if (resume.education && resume.education.length > 0) {
    children.push(createSectionHeading(labels.education));

    for (const edu of resume.education) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: edu.degree,
              bold: true,
              size: 21,
              font: 'Arial',
              color: '0F172A',
            }),
            new TextRun({
              text: ` — ${edu.institution} (${edu.year})`,
              size: 21,
              font: 'Arial',
              color: '334155',
            }),
          ],
          spacing: { before: 60, after: 40 },
        })
      );
    }
  }

  // Competências Técnicas
  if (resume.skills && resume.skills.length > 0) {
    children.push(
      createSectionHeading(labels.skills),
      new Paragraph({
        children: [
          new TextRun({
            text: resume.skills.join(' • '),
            size: 21,
            font: 'Arial',
            color: '1E293B',
          }),
        ],
        spacing: { after: 100, line: 276 },
      })
    );
  }

  // Certificações
  if (resume.certifications && resume.certifications.length > 0) {
    children.push(createSectionHeading(labels.certifications));

    for (const cert of resume.certifications) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: cert,
              size: 21,
              font: 'Arial',
              color: '1E293B',
            }),
          ],
          bullet: { level: 0 },
          spacing: { after: 40 },
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 850, // ~15mm
              right: 1020, // ~18mm
              bottom: 850,
              left: 1020,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const safeName = resume.fullName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName || 'Curriculo'}_ATS_${language}.docx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}