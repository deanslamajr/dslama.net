import React from 'react';
import Link from 'next/link';
import { ApolloError } from '@apollo/client';

import { Ornament } from './Ornament';
import { PageName } from './types';

type PageProps = {
  name: PageName;
  title: string;
  summary?: string;
  // The HTTP status code, on the error page only.
  status?: number;
  // A page with a query passes its error, and isLoading while it has no data.
  error?: ApolloError;
  isLoading?: boolean;
  children?: React.ReactNode;
};

const stateOf = ({ error, isLoading }: PageProps) => {
  if (error) return 'error';
  return isLoading ? 'loading' : 'ready';
};

const Loading: React.FC = () => (
  <p className="page-status" role="status">
    <span className="page-status-text">Loading</span>
    <Ornament slot="status" />
  </p>
);

const QueryError: React.FC<{ error: ApolloError }> = ({ error }) => (
  <p className="page-status page-status--error" role="alert">
    <span className="page-status-text">Something broke.</span>
    {process.env.NODE_ENV !== 'production' && (
      <>
        {' '}
        <span className="page-status-detail">{error.message}</span>
      </>
    )}
    <Ornament slot="status" />
  </p>
);

// The frame of every public page: skins/CONTRACT.md, sections 3 and 4.
export const Page: React.FC<PageProps> = props => {
  const { name, title, summary, status, error, children } = props;
  const state = stateOf(props);

  return (
    <main
      className={`page page--${name}`}
      id="main"
      tabIndex={-1}
      data-page={name}
      data-state={state}
      data-status={status}
      aria-busy={state === 'loading' || undefined}>
      <Ornament slot="page-top" />
      <header className="page-head">
        <h1 className="page-title">{title}</h1>
        {state === 'ready' && summary && (
          <p className="page-summary">{summary}</p>
        )}
      </header>
      {state === 'loading' && <Loading />}
      {error && <QueryError error={error} />}
      {state === 'ready' && children}
      <Ornament slot="page-bottom" />
    </main>
  );
};

export const HomeLink: React.FC = () => (
  <p className="page-action">
    <Link className="link" href="/" data-kind="home">
      Go to the home page
    </Link>
  </p>
);
