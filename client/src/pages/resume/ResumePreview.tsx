import React from 'react';
import type { ResumeData } from './exportDocx';
import styles from './ResumeTemplates.module.css';

export type TemplateType = 'modern' | 'professional' | 'minimal' | 'academic';

interface Props {
  data: ResumeData;
  template: TemplateType;
}

export const ResumePreview: React.FC<Props> = ({ data, template }) => {
  const { contact, summary, education, skills, experience, projects, certifications, achievements } = data;

  return (
    <div className={`${styles.paper} ${styles[template]}`} id="resume-preview-document">
      {/* Header */}
      <header className={styles.header}>
        <h1 className={styles.name}>{contact.name || 'Your Full Name'}</h1>
        <div className={styles.contactLine}>
          {contact.email && <span className={styles.contactItem}>{contact.email}</span>}
          {contact.phone && <span className={styles.contactItem}>• {contact.phone}</span>}
          {contact.location && <span className={styles.contactItem}>• {contact.location}</span>}
          {contact.linkedin && (
            <span className={styles.contactItem}>
              • <a href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            </span>
          )}
          {contact.github && (
            <span className={styles.contactItem}>
              • <a href={contact.github} target="_blank" rel="noreferrer">GitHub</a>
            </span>
          )}
          {contact.portfolio && (
            <span className={styles.contactItem}>
              • <a href={contact.portfolio} target="_blank" rel="noreferrer">Portfolio</a>
            </span>
          )}
        </div>
      </header>

      {/* Summary */}
      {summary?.trim() && (
        <section>
          <h2 className={styles.sectionTitle}>Summary</h2>
          <p className={styles.summaryText}>{summary}</p>
        </section>
      )}

      {/* Experience */}
      {experience && experience.length > 0 && (
        <section>
          <h2 className={styles.sectionTitle}>Experience</h2>
          {experience.map((exp, idx) => (
            <div key={idx} className={styles.itemBlock}>
              <div className={styles.itemHeader}>
                <div>
                  <span className={styles.itemTitle}>{exp.title || 'Role'}</span>
                  {exp.company && <span className={styles.itemSubtitle}>, {exp.company}</span>}
                </div>
                <span className={styles.itemDates}>
                  {exp.startDate || ''} – {exp.isCurrent ? 'Present' : exp.endDate || ''}
                </span>
              </div>
              {exp.description && (
                <ul className={styles.itemBullets}>
                  {exp.description
                    .split('\n')
                    .map(line => line.trim())
                    .filter(Boolean)
                    .map((bullet, bIdx) => (
                      <li key={bIdx}>{bullet.replace(/^[•\-\*]\s*/, '')}</li>
                    ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Projects */}
      {projects && projects.length > 0 && (
        <section>
          <h2 className={styles.sectionTitle}>Projects</h2>
          {projects.map((proj, idx) => (
            <div key={idx} className={styles.itemBlock}>
              <div className={styles.itemHeader}>
                <div>
                  <span className={styles.itemTitle}>{proj.name || 'Project'}</span>
                  {proj.tech && proj.tech.length > 0 && (
                    <span className={styles.itemDates}> | {proj.tech.join(', ')}</span>
                  )}
                </div>
                {proj.github && (
                  <span className={styles.itemDates}>
                    <a href={proj.github} target="_blank" rel="noreferrer">Link</a>
                  </span>
                )}
              </div>
              {proj.description && (
                <ul className={styles.itemBullets}>
                  {proj.description
                    .split('\n')
                    .map(line => line.trim())
                    .filter(Boolean)
                    .map((bullet, bIdx) => (
                      <li key={bIdx}>{bullet.replace(/^[•\-\*]\s*/, '')}</li>
                    ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Education */}
      {education && education.length > 0 && (
        <section>
          <h2 className={styles.sectionTitle}>Education</h2>
          {education.map((edu, idx) => (
            <div key={idx} className={styles.itemBlock}>
              <div className={styles.itemHeader}>
                <div>
                  <span className={styles.itemTitle}>{edu.institution || 'University'}</span>
                  <span className={styles.itemSubtitle}>
                    {edu.degree ? ` — ${edu.degree}` : ''}
                    {edu.field ? ` in ${edu.field}` : ''}
                  </span>
                </div>
                <span className={styles.itemDates}>
                  {edu.year || ''}
                  {edu.cgpa ? ` (CGPA: ${edu.cgpa})` : ''}
                </span>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Skills */}
      {skills && skills.length > 0 && (
        <section>
          <h2 className={styles.sectionTitle}>Technical Skills</h2>
          <div className={styles.skillsContainer}>
            {template === 'modern' ? (
              skills.map((s, idx) => (
                <span key={idx} className={styles.skillPill}>{s.name}</span>
              ))
            ) : (
              <span>{skills.map(s => s.name).filter(Boolean).join(' • ')}</span>
            )}
          </div>
        </section>
      )}

      {/* Certifications */}
      {certifications && certifications.length > 0 && (
        <section>
          <h2 className={styles.sectionTitle}>Certifications</h2>
          <ul className={styles.itemBullets}>
            {certifications.map((c, idx) => (
              <li key={idx}>
                <strong>{c.name}</strong>
                {c.issuer ? ` — ${c.issuer}` : ''}
                {c.date ? ` (${c.date})` : ''}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Achievements */}
      {achievements && achievements.length > 0 && (
        <section>
          <h2 className={styles.sectionTitle}>Achievements & Honors</h2>
          <ul className={styles.itemBullets}>
            {achievements.map((ach, idx) => (
              <li key={idx}>{ach}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
