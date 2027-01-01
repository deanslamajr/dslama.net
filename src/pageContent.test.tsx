/**
 * @jest-environment jsdom
 */
// Renders the real pages with the content of the live site and checks that every
// field shows. It is not in src/pages, because Next serves each file there.
import React from 'react';
import { ApolloProvider, DocumentNode } from '@apollo/client';
import { render } from '@testing-library/react';

import { Provider as EditModeProvider } from './contexts/EditModeState';
import {
  FetchAboutDocument,
  FetchPostsDocument,
  FetchProjectsDocument,
  FetchReadingsDocument,
} from './graphql/generated/ops';
import { initializeApollo } from './graphql/useApollo';
import About from './pages';
import Posts from './pages/posts';
import Projects from './pages/projects';
import Readings from './pages/readings';
import content from '../test/fixtures/live-content.json';

// It loads the schema and Prisma, which only the server uses.
jest.mock('./graphql/getStaticPropsFactory', () => jest.fn());

const { aboutPage, postsPage, projectsPage, readingsPage } = content;

// jsdom has no fetch, and the client asks for one. The cache holds all the data.
const fetchMock = jest.fn(() => new Promise<Response>(() => undefined));
beforeAll(() => {
  window.fetch = fetchMock;
});
afterEach(() => expect(fetchMock).not.toHaveBeenCalled());

const typed = <T extends object>(name: string, rows: T[]) =>
  rows.map(row => ({ __typename: name, ...row }));

// Fills the cache of the app's own client, as getStaticProps does.
const renderPage = (
  PageComponent: React.ComponentType,
  query: DocumentNode,
  data: Record<string, unknown>
) => {
  const client = initializeApollo({});
  client.writeQuery({ query, data });
  const { container } = render(
    <ApolloProvider client={client}>
      <EditModeProvider>
        <PageComponent />
      </EditModeProvider>
    </ApolloProvider>
  );
  return container;
};

// The text of the only match, or '' when there is no match.
const textOf = (parent: Element, selector: string): string => {
  const found = parent.querySelectorAll(selector);
  expect(found.length).toBeLessThanOrEqual(1);
  return found[0]?.textContent ?? '';
};

const linkOf = (parent: Element, selector: string) => ({
  text: textOf(parent, selector),
  href: parent.querySelector(selector)?.getAttribute('href'),
});

// Not formatDate, so that a mistake there shows here.
const longDate = (epoch: number) =>
  new Date(epoch).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

// The tags of the stored texts that the pages turn into elements or drop. The
// quotes also name <div>, <section>, <html> and <body> as words of the text.
const TAGS =
  /<\/?(?:a|b|br|code|h[1-6]|i|li|ol|pre|strong|ul)(?:\s[^<>]*)?\/?>/g;
const withoutSpace = (text: string) => text.replace(/\s+/g, '');
const visibleText = (stored: string) => withoutSpace(stored.replace(TAGS, ''));

const itemsOf = (container: Element, count: number) => {
  const items = Array.from(container.querySelectorAll('ol.items > li'));
  // An empty fixture would check nothing.
  expect(count).toBeGreaterThan(0);
  expect(items).toHaveLength(count);
  return items;
};

it('shows every post with its link, snippet and date', () => {
  const { posts, summary } = postsPage;
  const container = renderPage(Posts, FetchPostsDocument, {
    postsPage: {
      __typename: 'PostsPage',
      summary,
      posts: typed('Post', posts),
    },
  });

  expect(textOf(container, 'h1')).toBe('posts');
  expect(textOf(container, '.page-summary')).toBe(summary);
  expect(
    itemsOf(container, posts.length).map(item => ({
      title: linkOf(item, 'h2 a'),
      snippet: textOf(item, '.item-text'),
      date: textOf(item, 'time.item-date'),
    }))
  ).toEqual(
    posts.map(({ title, url, snippet, originalPublishDate }) => ({
      title: { text: title, href: url },
      snippet,
      date: longDate(originalPublishDate),
    }))
  );
});

it('shows every project with its texts, date and links', () => {
  const { projects, summary } = projectsPage;
  const container = renderPage(Projects, FetchProjectsDocument, {
    projectsPage: {
      __typename: 'ProjectsPage',
      summary,
      projects: typed('Project', projects),
    },
  });

  expect(textOf(container, 'h1')).toBe('projects');
  expect(textOf(container, '.page-summary')).toBe(summary);
  expect(
    itemsOf(container, projects.length).map(item => ({
      name: linkOf(item, 'h2 a'),
      description: textOf(item, '.item-lede'),
      summary: withoutSpace(textOf(item, '.item-text')),
      date: textOf(item, 'time.item-date'),
      source: linkOf(item, 'a[data-kind="source"]'),
    }))
  ).toEqual(
    projects.map(project => ({
      name: { text: project.name, href: project.appUrl },
      description: project.description,
      summary: visibleText(project.summary),
      date: longDate(project.originalPublishDate),
      source: { text: 'source', href: project.sourceUrl },
    }))
  );
  expect(container.textContent?.match(TAGS)).toBeNull();

  const trakTaco = itemsOf(container, projects.length).find(
    item => textOf(item, 'h2') === 'trak taco'
  ) as Element;
  const link = trakTaco.querySelector('.item-text a');
  expect(link?.textContent).toBe('React Universally');
  expect(link?.getAttribute('href')).toBe(
    'https://github.com/ctrlplusb/react-universally'
  );
  expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
});

it('shows every reading with its link, source, quote and dates', () => {
  const { readings, summary } = readingsPage;
  const container = renderPage(Readings, FetchReadingsDocument, {
    readingsPage: {
      __typename: 'ReadingsPage',
      summary,
      readings: typed('Reading', readings),
    },
  });

  expect(textOf(container, 'h1')).toBe('readings');
  expect(textOf(container, '.page-summary')).toBe(summary);
  expect(
    itemsOf(container, readings.length).map(item => ({
      title: linkOf(item, 'h2 a'),
      quote: withoutSpace(textOf(item, 'blockquote')),
      author: textOf(item, '.item-author'),
      publication: textOf(item, '.item-publication'),
      date: textOf(item, 'time.item-date'),
      found: textOf(item, '.item-found'),
    }))
  ).toEqual(
    readings.map(reading => ({
      title: { text: reading.title, href: reading.url },
      quote: visibleText(reading.quote),
      author: reading.author,
      publication: reading.publication,
      date: longDate(reading.publishDate),
      found: `found ${longDate(reading.foundDate)}`,
    }))
  );
  expect(container.textContent?.match(TAGS)).toBeNull();
  // The headings of a quote stay out of the outline of the page.
  expect(container.querySelectorAll('h1, h2, h3, h4, h5, h6')).toHaveLength(
    readings.length + 1
  );
  expect(
    Array.from(container.querySelectorAll('.item-subhead'), e => e.textContent)
  ).toContain('What is a Render Callback?');
  expect(container.querySelectorAll('.item-text pre').length).toBeGreaterThan(
    3
  );
});

it('shows the summary, the bio, the picture and every link on the about page', () => {
  const { links, bio, pictureURL, title } = aboutPage;
  const container = renderPage(About, FetchAboutDocument, {
    aboutPage: {
      __typename: 'AboutPage',
      ...aboutPage,
      links: typed('Link', links),
    },
  });
  const words = (text: string) => text.trim().split(/\s+/);

  expect(textOf(container, 'h1')).toBe('about');
  expect(textOf(container, '.page-summary')).toBe(title);
  expect(words(textOf(container, '.about-bio'))).toEqual(words(bio));
  expect(
    container.querySelector('.about-picture img')?.getAttribute('src')
  ).toBe(pictureURL);
  expect(links.length).toBeGreaterThan(0);
  expect(
    Array.from(container.querySelectorAll('.about-links > li')).map(item =>
      linkOf(item, 'a')
    )
  ).toEqual(links.map(({ name, url }) => ({ text: name, href: url })));
});
