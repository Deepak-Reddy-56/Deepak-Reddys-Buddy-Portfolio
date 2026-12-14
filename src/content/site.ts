/** Site-wide facts and public contact destinations confirmed by Deepak. */
export const site = {
  name: 'Deepak Reddy',
  monogram: 'DR',
  tagline: 'I build software, end to end.',
  location: 'Bengaluru, India',
  education: {
    degree: 'B.Tech, Computer Science',
    institution: 'CHRIST (Deemed to be University)',
    graduation: '2028',
  },
  contact: {
    email: 'deepakreddy56work@gmail.com',
    linkedin: 'https://www.linkedin.com/in/deepak-reddy-4937b6315/',
    phone: '+919108071175',
    phoneDisplay: '+91 91080 71175',
    github: 'https://github.com/Deepak-Reddy-56',
  },
} as const;

export type SocialLink = { label: string; href: string; external: boolean };

/** Social / contact links that actually have a destination. */
export function socialLinks(): SocialLink[] {
  const links: SocialLink[] = [{ label: 'GitHub', href: site.contact.github, external: true }];
  if (site.contact.linkedin) links.push({ label: 'LinkedIn', href: site.contact.linkedin, external: true });
  if (site.contact.email) links.push({ label: 'Email', href: `mailto:${site.contact.email}`, external: false });
  return links;
}
