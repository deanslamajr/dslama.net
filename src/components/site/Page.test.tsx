/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { ApolloError } from '@apollo/client';

import { Bio } from './Bio';
import { Page } from './Page';

const renderPage = (props: Partial<React.ComponentProps<typeof Page>>) =>
  render(
    <Page name="posts" title="posts" summary="the summary" {...props}>
      <p>body</p>
    </Page>
  ).container.querySelector('main') as HTMLElement;

it('shows the summary and the body when the page is ready', () => {
  const main = renderPage({});
  expect(main.dataset.state).toBe('ready');
  expect(main.hasAttribute('aria-busy')).toBe(false);
  expect(main.textContent).toBe('poststhe summarybody');
});

it('shows only the heading and the status while it loads', () => {
  const main = renderPage({ isLoading: true });
  expect(main.dataset.state).toBe('loading');
  expect(main.getAttribute('aria-busy')).toBe('true');
  expect(screen.getByRole('status').textContent).toBe('Loading');
  expect(main.textContent).toBe('postsLoading');
});

it('shows an alert when the query fails', () => {
  const main = renderPage({
    error: new ApolloError({ errorMessage: 'no database' }),
    isLoading: true,
  });
  expect(main.dataset.state).toBe('error');
  expect(screen.getByRole('alert').textContent).toBe(
    'Something broke. no database'
  );
  expect(main.textContent).not.toContain('body');
});

it('renders the bio without ids, classes or a second h1', () => {
  const { container } = render(
    <Bio
      markdown={
        '# main\n\nText with [a link](https://example.org) and [a bad one](javascript:x).\n\n```js\n1\n```'
      }
    />
  );
  const bio = container.querySelector('.about-bio') as HTMLElement;
  expect(Array.from(bio.children).map(({ tagName }) => tagName)).toEqual([
    'H2',
    'P',
    'PRE',
  ]);
  expect(bio.querySelectorAll('[id], [class]')).toHaveLength(0);
  expect(bio.querySelectorAll('a[href]')).toHaveLength(1);
});
