import { BuddySeat } from '../../components/buddy/BuddySeat';
import { Icon } from '../../components/ui/Icon';
import { SectionLabel } from '../../components/ui/SectionLabel';
import { TwoTone } from '../../components/ui/TwoTone';
import { dialogue } from '../../content/dialogue';
import { getSection } from '../../content/sections';
import { site } from '../../content/site';
import section from './section.module.css';
import styles from './ContactSection.module.css';

export function ContactSection() {
  const { number, label } = getSection('contact');
  const { email, linkedin, phone, phoneDisplay, github } = site.contact;
  const details = [
    { label: 'Email', text: email, href: `mailto:${email}`, external: false },
    { label: 'Phone', text: phoneDisplay, href: `tel:${phone}`, external: false },
    { label: 'LinkedIn', text: linkedin.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, ''), href: linkedin, external: true },
    { label: 'GitHub', text: github.replace(/^https:\/\//, ''), href: github, external: true },
  ];

  return (
    <section id="contact" className={`${section.section} ${styles.contact}`} aria-labelledby="contact-label">
      <div className={section.column}>
        <BuddySeat seat="contact" size="inline" line={dialogue.contact} className={section.opener} />
        <div className={section.label}>
          <SectionLabel number={number} label={label} id="contact-label" />
        </div>
        <TwoTone lead="Building something, or hiring someone who builds?" rest="Tell me what you’re making." />

        <dl className={styles.details}>
          {details.map(({ label, text, href, external }) => (
            <div key={label} className={styles.detail}>
              <dt>{label}</dt>
              <dd>
                <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                  <span>{text}</span>
                  <Icon name={external ? 'arrow-up-right' : 'arrow-right'} size={14} />
                  {external ? <span className="visually-hidden"> (opens in a new tab)</span> : null}
                </a>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
