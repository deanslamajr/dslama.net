import { PageName } from './types';

// The order of the nav, and of the keys 1 to 4 in PageKeys.tsx.
export const NAV_PAGES: { name: PageName; href: string }[] = [
  { name: 'about', href: '/' },
  { name: 'posts', href: '/posts' },
  { name: 'projects', href: '/projects' },
  { name: 'readings', href: '/readings' },
];
