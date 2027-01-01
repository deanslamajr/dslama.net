// Turns a stored text that can hold old HTML into plain data that React renders
// (skins/CONTRACT.md, section 3.6). No tag and no attribute of the text reaches
// the page. Only the node types below do.
import { isAllowedUrl, HTTP_PROTOCOLS } from './contentPolicy';

export type RichInline =
  | { type: 'text'; text: string }
  | { type: 'code'; text: string }
  | { type: 'break' }
  | { type: 'strong' | 'em'; children: RichInline[] }
  | { type: 'link'; href: string; children: RichInline[] };

export type RichBlock =
  | { type: 'paragraph' | 'heading'; children: RichInline[] }
  | { type: 'pre'; text: string };

type Tag = {
  type: 'tag';
  raw: string;
  name: string;
  isEnd: boolean;
  attributes: string;
  // The index of the end tag, on a start tag that has one.
  end?: number;
  isPaired?: boolean;
};
type Code = { type: 'code'; isPre: boolean; content: string };
type Token = Tag | Code | { type: 'text'; raw: string };

// An open format. The index of its end tag identifies it.
type Format = { type: 'strong' | 'em' | 'link'; href?: string; end: number };
type Leaf = { type: 'text' | 'code'; text: string } | { type: 'break' };
type Run = { leaf: Leaf; formats: Format[] };

const ATTRIBUTES = `(?:\\s+[a-z][\\w:-]*(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s"'<>=\`]+))?)*`;
// Code comes first, so that a tag in a code sample never pairs with one outside.
const TOKEN = new RegExp(
  `<(pre|code)${ATTRIBUTES}\\s*>((?:(?!<\\1[\\s>])[^])*?)</\\1\\s*>` +
    `|<(/?)([a-z][a-z0-9]*)(${ATTRIBUTES})\\s*/?>`,
  'gi'
);

const INLINE_NAMES =
  'a abbr b bdi bdo big cite code data del dfn em font i ins kbd label mark q s samp small span strike strong sub sup time tt u var';
const LINE_NAMES =
  'address article aside body caption center dd details div dt fieldset figcaption footer form head header html legend li main nav section summary tbody td tfoot th thead title tr';
const PARAGRAPH_NAMES =
  'blockquote dl figure h1 h2 h3 h4 h5 h6 hr ol p pre table ul';
const OTHER_NAMES =
  'audio button canvas embed iframe img input link meta object option picture script select source style svg template textarea video wbr';
const setOf = (...names: string[]) => new Set(names.join(' ').split(' '));
const KNOWN = setOf(
  INLINE_NAMES,
  LINE_NAMES,
  PARAGRAPH_NAMES,
  OTHER_NAMES,
  'br'
);
const LINES = setOf(LINE_NAMES);
const PARAGRAPHS = setOf(PARAGRAPH_NAMES);
// These work without an end tag.
const SINGLE = setOf('br hr p');

const FORMATS: Record<string, Format['type'] | undefined> = {
  a: 'link',
  b: 'strong',
  strong: 'strong',
  i: 'em',
  em: 'em',
};

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
};

const decode = (text: string): string =>
  text.replace(
    /&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi,
    (raw, decimal?: string, hex?: string, name?: string) => {
      if (name) return ENTITIES[name.toLowerCase()] ?? raw;
      const code = decimal ? parseInt(decimal, 10) : parseInt(hex || '', 16);
      const isCharacter =
        code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff);
      return isCharacter ? String.fromCodePoint(code) : raw;
    }
  );

const tokenize = (source: string): Token[] => {
  const tokens: Token[] = [];
  let index = 0;
  const addText = (end: number) => {
    if (end > index) {
      tokens.push({ type: 'text', raw: source.slice(index, end) });
    }
  };
  for (const match of Array.from(source.matchAll(TOKEN))) {
    const [raw, codeName, content, slash, name, attributes] = match;
    // An unknown name, such as <dependency>, stays in the text.
    if (!codeName && !KNOWN.has(name.toLowerCase())) continue;
    addText(match.index);
    index = match.index + raw.length;
    tokens.push(
      codeName
        ? { type: 'code', isPre: codeName.toLowerCase() === 'pre', content }
        : {
            type: 'tag',
            raw,
            name: name.toLowerCase(),
            isEnd: Boolean(slash),
            attributes,
          }
    );
  }
  addText(source.length);

  const open = new Map<string, Tag[]>();
  tokens.forEach((token, position) => {
    if (token.type !== 'tag') return;
    const starts = open.get(token.name) ?? [];
    open.set(token.name, starts);
    if (!token.isEnd) {
      starts.push(token);
      return;
    }
    const start = starts.pop();
    if (start) {
      start.end = position;
      start.isPaired = true;
      token.isPaired = true;
    }
  });
  return tokens;
};

// A bare tag without a partner is a word of the text, as in "elements like
// <div> or <section>". With attribute values, it is broken markup.
const isMention = ({ name, isPaired, attributes }: Tag): boolean =>
  !isPaired && !SINGLE.has(name) && !attributes.includes('=');

// The old texts mix <br> and line breaks in code. Side by side they are one.
const codeText = (content: string): string =>
  tokenize(content.replace(/(?:\n[ \t]*)?<br\s*\/?>(?:[ \t]*\n)?/gi, '\n'))
    .map(token => {
      if (token.type === 'text') return decode(token.raw);
      if (token.type === 'code') return codeText(token.content);
      return isMention(token) ? token.raw : '';
    })
    .join('')
    .replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g, '');

const hrefOf = (attributes: string): string | undefined => {
  const match = /\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+))/i.exec(attributes);
  const href = match && decode(match[1] ?? match[2] ?? match[3]).trim();
  return href && isAllowedUrl(href, HTTP_PROTOCOLS) ? href : undefined;
};

// Puts neighbours that share a format into one element.
const nest = (runs: Run[], depth = 0): RichInline[] => {
  const nodes: RichInline[] = [];
  let index = 0;
  while (index < runs.length) {
    const format = runs[index].formats[depth];
    if (!format) {
      nodes.push(runs[index].leaf);
      index += 1;
      continue;
    }
    let end = index + 1;
    while (end < runs.length && runs[end].formats[depth] === format) end += 1;
    const children = nest(runs.slice(index, end), depth + 1);
    nodes.push(
      format.type === 'link'
        ? { type: 'link', href: format.href as string, children }
        : { type: format.type, children }
    );
    index = end;
  }
  return nodes;
};

export const parseRichText = (stored: string): RichBlock[] => {
  const blocks: RichBlock[] = [];
  let runs: Run[] = [];
  let formats: Format[] = [];
  // The index of the end tag of the open heading.
  let headingEnd: number | undefined;
  // The line breaks since the last content. Two or more end the paragraph.
  let breaks = 0;

  const trimEnd = () => {
    while (runs.length) {
      const { leaf } = runs[runs.length - 1];
      if (leaf.type !== 'text') return;
      leaf.text = leaf.text.replace(/[ \t\n]+$/, '');
      if (leaf.text) return;
      runs.pop();
    }
  };
  const endBlock = () => {
    trimEnd();
    if (runs.length) {
      const type = headingEnd === undefined ? 'paragraph' : 'heading';
      blocks.push({ type, children: nest(runs) });
    }
    runs = [];
    breaks = 0;
  };
  const add = (type: 'text' | 'code', raw: string) => {
    const isLineStart = breaks > 0 || !runs.length;
    const text =
      type === 'text' && isLineStart ? raw.replace(/^[ \t\n]+/, '') : raw;
    if (!text) return;
    if (breaks > 1) endBlock();
    if (breaks === 1) trimEnd();
    if (breaks === 1 && runs.length) {
      const before = runs[runs.length - 1].formats;
      runs.push({
        leaf: { type: 'break' },
        formats: formats.filter((format, i) => before[i] === format),
      });
    }
    breaks = 0;
    runs.push({ leaf: { type, text }, formats });
  };
  const addCode = ({ isPre, content }: Code) => {
    const text = codeText(content);
    if (isPre || text.includes('\n')) {
      endBlock();
      if (text.trim()) blocks.push({ type: 'pre', text });
    } else {
      add('code', text);
    }
  };
  const addTag = (tag: Tag, index: number) => {
    const { name, isEnd, end, attributes } = tag;
    if (name === 'br') breaks += 1;
    if (LINES.has(name)) breaks = Math.max(breaks, 1);
    if (PARAGRAPHS.has(name)) endBlock();
    if (isEnd) {
      formats = formats.filter(format => format.end !== index);
      if (headingEnd === index) headingEnd = undefined;
      return;
    }
    if (end === undefined) return;
    if (/^h[1-6]$/.test(name) && headingEnd === undefined) headingEnd = end;
    const type = FORMATS[name];
    const href = type === 'link' ? hrefOf(attributes) : undefined;
    const isOpen = formats.some(format => format.type === type);
    if (type && !isOpen && (type !== 'link' || href)) {
      formats = [...formats, { type, href, end }];
    }
  };

  tokenize(stored.replace(/\r\n?/g, '\n')).forEach((token, index) => {
    if (token.type === 'code') addCode(token);
    else if (token.type === 'text') add('text', decode(token.raw));
    else if (isMention(token)) add('text', token.raw);
    else addTag(token, index);
  });
  endBlock();
  return blocks;
};
