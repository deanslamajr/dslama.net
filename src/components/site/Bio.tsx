import React from 'react';
import Markdown from 'markdown-to-jsx';

import { LINK_PROTOCOLS, safeUrl } from '../../contentPolicy';

type Children = { children?: React.ReactNode };

const SafeLink: React.FC<Children & { href?: string; title?: string }> = ({
  href,
  title,
  children,
}) => (
  <a
    href={safeUrl(href, LINK_PROTOCOLS)}
    title={title}
    target="_blank"
    rel="noopener noreferrer">
    {children}
  </a>
);

const SafeImage: React.FC<{ src?: string; alt?: string; title?: string }> = ({
  src,
  alt,
  title,
}) => {
  const url = safeUrl(src);
  return url ? <img src={url} alt={alt || ''} title={title} /> : null;
};

// Drops the attributes that the renderer adds, such as ids and classes. An id
// from a heading could repeat an id of the page.
const plain = (Tag: 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'code') => {
  const Plain: React.FC<Children> = ({ children }) => <Tag>{children}</Tag>;
  return { component: Plain };
};

const options = {
  disableParsingRawHTML: true,
  forceBlock: true,
  wrapper: React.Fragment,
  overrides: {
    a: { component: SafeLink },
    img: { component: SafeImage },
    code: plain('code'),
    // One level down, because the page has its own h1.
    h1: plain('h2'),
    h2: plain('h3'),
    h3: plain('h4'),
    h4: plain('h5'),
    h5: plain('h6'),
    h6: plain('h6'),
  },
};

export const Bio: React.FC<{ markdown: string }> = ({ markdown }) =>
  markdown.trim() ? (
    <div className="about-bio">
      <Markdown options={options}>{markdown}</Markdown>
    </div>
  ) : null;
