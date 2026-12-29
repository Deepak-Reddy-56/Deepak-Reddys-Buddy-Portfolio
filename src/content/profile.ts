import { site } from './site';

/**
 * Deepak's profile, shown when Buddy introduces him. Every value here comes
 * from facts already confirmed for the site; nothing is invented.
 */
export const profile = {
  name: 'Deepak',
  role: 'Software developer',
  /**
   * Portrait shown during Buddy’s introduction. A missing photo falls back to the monogram.
   */
  photo: '/deepak.webp' as string | null,
  bio: {
    lead: 'I build software, end to end.',
    rest: 'Backend systems, full-stack products and tools that solve a real problem. I like knowing what happens between a click and the response.',
  },
  stats: [
    { term: 'Studying', value: site.education.degree },
    { term: 'University', value: 'CHRIST University' },
    { term: 'Graduating', value: site.education.graduation },
    { term: 'Based in', value: site.location },
  ],
} as const;
