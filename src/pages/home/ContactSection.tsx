import type { FormEvent } from 'react';
import { BuddySeat } from '../../components/buddy/BuddySeat';
import { Icon } from '../../components/ui/Icon';
import { SectionLabel } from '../../components/ui/SectionLabel';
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

  function sendEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? '').trim();
    const subject = 'Freelance enquiry: ' + read('service');
    const body = [
      'Name: ' + read('name'),
      'Email: ' + read('email'),
      'Service: ' + read('service'),
      'Budget: ' + read('budget'),
      '', 'Project details:', read('details')
    ].join('\n');
    window.location.href = 'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  return (
    <section id="contact" className={`${section.section} ${styles.contact}`} aria-labelledby="contact-label">
      <div className={section.column}>
        <BuddySeat seat="contact" size="inline" line={dialogue.contact} className={section.opener} />
        <div className={section.label}>
          <SectionLabel number={number} label={label} id="contact-label" />
        </div>

        <div className={styles.hire}>
          <h2>Need a software engineer?</h2>
          <p>I help small businesses and growing teams automate manual work, build reliable backend systems and develop custom internal tools.</p>
          <ul className={styles.services}>
            <li><strong>Business automation</strong><span>PDF and Excel workflows, reporting and data processing</span></li>
            <li><strong>Backend & API development</strong><span>Integrations, databases, authentication and bug fixes</span></li>
            <li><strong>Custom software</strong><span>Dashboards, document workflows and business websites</span></li>
          </ul>
          <h3>Tell me about your project</h3>
          <form className={styles.enquiry} onSubmit={sendEnquiry}>
            <label>Name<input name="name" autoComplete="name" required maxLength={100} /></label>
            <label>Email<input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
            <label>Service<select name="service" required defaultValue="">
              <option value="" disabled>Select a service</option>
              <option>Business automation</option><option>Backend & API development</option>
              <option>Custom internal software</option><option>Business website</option><option>Technical support</option><option>Other</option>
            </select></label>
            <label>Estimated budget<select name="budget" defaultValue="Not sure">
              <option>Not sure</option><option>Under ₹5,000</option><option>₹5,000–₹15,000</option>
              <option>₹15,000–₹30,000</option><option>₹30,000+</option>
            </select></label>
            <label>Project details<textarea name="details" rows={5} required maxLength={1500} placeholder="What would you like to build or automate?" /></label>
            <button type="submit">Open email enquiry</button>
            <p className={styles.hint}>This opens your email app with a prepared message; you choose when to send it. No data is stored by this site. Please do not include passwords or confidential files.</p>
          </form>
        </div>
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
