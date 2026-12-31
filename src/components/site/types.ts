import { NextPage } from 'next';

export type PageName =
  'about' | 'posts' | 'projects' | 'readings' | 'not-found' | 'error';

// A page component with a pageName renders inside the site shell. A page
// without one (the login page) renders as an editor page, outside .site.
export type SitePage<P = object> = NextPage<P> & { pageName?: PageName };
