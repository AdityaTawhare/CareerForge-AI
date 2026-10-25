import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';

export interface ResumeData {
  contact: {
    name: string;
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    github: string;
    portfolio?: string;
  };
  summary: string;
  education: Array<{
    institution: string;
    degree: string;
    field: string;
    year: number | null;
    cgpa: number | null;
  }>;
  skills: Array<{
    name: string;
    category?: string;
    level?: string;
  }>;
  experience: Array<{
    title: string;
    company: string;
    startDate: string;
    endDate: string;
    isCurrent?: boolean;
    description: string;
    tech?: string[];
  }>;
  projects: Array<{
    name: string;
    description: string;
    tech?: string[];
    url?: string;
    github?: string;
  }>;
  certifications?: Array<{
    name: string;
    issuer: string;
    date: string;
    url?: string;
  }>;
  achievements?: string[];
}

export async function exportResumeToDocx(data: ResumeData, filename = 'resume.docx') {
  const children: Paragraph[] = [];

  // Header / Name
  children.push(
    new Paragraph({
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: data.contact.name || 'Your Name',
          bold: true,
          size: 32,
          font: 'Arial',
        }),
      ],
    })
  );

  // Contact Info Line
  const contactParts = [
    data.contact.email,
    data.contact.phone,
    data.contact.location,
    data.contact.linkedin,
    data.contact.github,
    data.contact.portfolio,
  ].filter(Boolean);

  if (contactParts.length > 0) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
        children: [
          new TextRun({
            text: contactParts.join('  |  '),
            size: 20,
            font: 'Arial',
            color: '555555',
          }),
        ],
      })
    );
  }

  const addHeading = (title: string) => {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 120 },
        children: [
          new TextRun({
            text: title.toUpperCase(),
            bold: true,
            size: 24,
            font: 'Arial',
          }),
        ],
      })
    );
  };

  // Summary
  if (data.summary?.trim()) {
    addHeading('Professional Summary');
    children.push(
      new Paragraph({
        spacing: { after: 180 },
        children: [
          new TextRun({
            text: data.summary,
            size: 21,
            font: 'Arial',
          }),
        ],
      })
    );
  }

  // Experience
  if (data.experience?.length > 0) {
    addHeading('Work Experience');
    data.experience.forEach(exp => {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          children: [
            new TextRun({ text: exp.title, bold: true, size: 22, font: 'Arial' }),
            new TextRun({ text: ` — ${exp.company}`, bold: false, size: 22, font: 'Arial' }),
            new TextRun({
              text: ` (${exp.startDate || ''} - ${exp.isCurrent ? 'Present' : exp.endDate || ''})`,
              italics: true,
              size: 20,
              font: 'Arial',
              color: '666666',
            }),
          ],
        })
      );

      if (exp.description) {
        exp.description.split('\n').forEach(line => {
          if (line.trim()) {
            children.push(
              new Paragraph({
                bullet: { level: 0 },
                spacing: { after: 40 },
                children: [
                  new TextRun({
                    text: line.replace(/^[•\-\*]\s*/, ''),
                    size: 21,
                    font: 'Arial',
                  }),
                ],
              })
            );
          }
        });
      }
    });
  }

  // Projects
  if (data.projects?.length > 0) {
    addHeading('Projects');
    data.projects.forEach(proj => {
      const techText = proj.tech && proj.tech.length ? ` [${proj.tech.join(', ')}]` : '';
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          children: [
            new TextRun({ text: proj.name, bold: true, size: 22, font: 'Arial' }),
            new TextRun({ text: techText, italics: true, size: 20, font: 'Arial', color: '444444' }),
          ],
        })
      );

      if (proj.description) {
        proj.description.split('\n').forEach(line => {
          if (line.trim()) {
            children.push(
              new Paragraph({
                bullet: { level: 0 },
                spacing: { after: 40 },
                children: [
                  new TextRun({
                    text: line.replace(/^[•\-\*]\s*/, ''),
                    size: 21,
                    font: 'Arial',
                  }),
                ],
              })
            );
          }
        });
      }
    });
  }

  // Education
  if (data.education?.length > 0) {
    addHeading('Education');
    data.education.forEach(edu => {
      const details = [
        edu.degree,
        edu.field,
        edu.year ? String(edu.year) : null,
        edu.cgpa ? `CGPA: ${edu.cgpa}` : null,
      ].filter(Boolean).join(' • ');

      children.push(
        new Paragraph({
          spacing: { before: 60, after: 40 },
          children: [
            new TextRun({ text: edu.institution, bold: true, size: 22, font: 'Arial' }),
            new TextRun({ text: ` — ${details}`, size: 21, font: 'Arial' }),
          ],
        })
      );
    });
  }

  // Skills
  if (data.skills?.length > 0) {
    addHeading('Technical Skills');
    const skillList = data.skills.map(s => s.name).filter(Boolean).join(', ');
    children.push(
      new Paragraph({
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: skillList,
            size: 21,
            font: 'Arial',
          }),
        ],
      })
    );
  }

  // Certifications
  if (data.certifications && data.certifications.length > 0) {
    addHeading('Certifications');
    data.certifications.forEach(cert => {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 40 },
          children: [
            new TextRun({ text: cert.name, bold: true, size: 21, font: 'Arial' }),
            new TextRun({ text: cert.issuer ? ` (${cert.issuer}${cert.date ? `, ${cert.date}` : ''})` : '', size: 20, font: 'Arial' }),
          ],
        })
      );
    });
  }

  // Achievements
  if (data.achievements && data.achievements.length > 0) {
    addHeading('Achievements');
    data.achievements.forEach(ach => {
      if (ach.trim()) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [
              new TextRun({ text: ach, size: 21, font: 'Arial' }),
            ],
          })
        );
      }
    });
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, bottom: 720, left: 720, right: 720 }, // 0.5 inch margins
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
