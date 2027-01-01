/**
 * @jest-environment jsdom
 * @jest-environment-options {"customExportConditions": ["node"]}
 */
// The option picks the server renderer for Node, because jsdom has no
// MessageChannel.
import React, { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { render } from '@testing-library/react';

import content from '../../../test/fixtures/live-content.json';
import { ItemText } from './ItemText';

const htmlOf = (element: React.ReactElement) =>
  render(element).container.innerHTML;

it('renders the markup of the contract for a project', () => {
  expect(
    htmlOf(
      <ItemText
        text={
          'a <a href="https://www.example.org/b">b</a><br>c <code>d</code>' +
          '<h2>e</h2><pre>f\n  g</pre><b>h</b> <i>i</i>'
        }
      />
    )
  ).toBe(
    '<div class="item-text">' +
      '<p>a <a href="https://www.example.org/b" data-kind="text" data-host="example.org" target="_blank" rel="noopener noreferrer">b</a><br>c <code>d</code></p>' +
      '<p class="item-subhead"><strong>e</strong></p>' +
      '<pre>f\n  g</pre>' +
      '<p><strong>h</strong> <em>i</em></p>' +
      '</div>'
  );
});

it('renders a quote with its source', () => {
  expect(htmlOf(<ItemText text="a" isQuote cite="https://example.org" />)).toBe(
    '<blockquote class="item-text item-quote" cite="https://example.org"><p>a</p></blockquote>'
  );
});

it('renders nothing for a text without content', () => {
  expect(htmlOf(<ItemText text=" <br> " />)).toBe('');
});

it('gives the browser the same markup as the server', async () => {
  const error = jest
    .spyOn(console, 'error')
    .mockImplementation(() => undefined);
  const texts = [
    ...content.readingsPage.readings.map(({ quote }) => quote),
    ...content.projectsPage.projects.map(({ summary }) => summary),
  ];
  const app = (
    <>
      {texts.map((text, index) => (
        <ItemText key={index} text={text} isQuote={index % 2 === 0} />
      ))}
    </>
  );
  const container = document.createElement('div');
  container.innerHTML = renderToString(app);
  const html = container.innerHTML;
  const onRecoverableError = jest.fn();
  await act(async () => {
    hydrateRoot(container, app, { onRecoverableError });
  });

  expect(container.innerHTML).toBe(html);
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
});
