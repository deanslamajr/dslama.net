import { parseRichText, RichBlock, RichInline } from './richText';

// A short notation, so that a test shows the whole result.
const inline = (nodes: RichInline[]): string =>
  nodes
    .map(node => {
      if (node.type === 'text') return node.text;
      if (node.type === 'code') return `{${node.text}}`;
      if (node.type === 'break') return '|';
      const name = node.type === 'link' ? node.href : node.type;
      return `(${name}: ${inline(node.children)})`;
    })
    .join('');
const show = (blocks: RichBlock[]) =>
  blocks.map(block =>
    block.type === 'pre'
      ? `pre ${block.text}`
      : `${block.type === 'heading' ? 'h' : 'p'} ${inline(block.children)}`
  );
const parse = (text: string) => show(parseRichText(text));

it.each([
  ['plain text', 'a text', ['p a text']],
  ['an empty text', '', []],
  ['only tags and spaces', ' <br> <b> </b><p></p>\n', []],
  ['one line break', 'a<br>b<br/>c<br />d', ['p a|b|c|d']],
  ['a line break next to new lines', 'a \n<br>\n b', ['p a|b']],
  ['two line breaks', 'a<br><br>\nb<br>\n<br>\n<br>c', ['p a', 'p b', 'p c']],
  ['line breaks at the edges', '<br><br>a<br>', ['p a']],
  ['a new line in the text', 'a\nb', ['p a\nb']],
  ['paragraphs', '<p>a</p>\n<p>b', ['p a', 'p b']],
  ['upper case', 'a<BR><B>b</B>', ['p a|(strong: b)']],
  ['a heading', 'a<h2>b <i>c</i></h2>\nd', ['p a', 'h b (em: c)', 'p d']],
  ['every heading level', '<h1>a</h1><h6>b</h6>', ['h a', 'h b']],
  [
    'bold and italic',
    '<b>a</b> <strong>b</strong> <i>c</i> <em>d</em>',
    ['p (strong: a) (strong: b) (em: c) (em: d)'],
  ],
  ['a format in a format', '<b>a <i>b</i></b>', ['p (strong: a (em: b))']],
  [
    'a format over two paragraphs',
    '<b>a<br><br>b</b> c',
    ['p (strong: a)', 'p (strong: b) c'],
  ],
  [
    'tags that cross',
    '<b>a <i>b</b> c</i> d',
    ['p (strong: a (em: b))(em:  c) d'],
  ],
  [
    'a list',
    'a<ol>\n <li>b</li>\n <li>c</li>\n</ol>\nd',
    ['p a', 'p b|c', 'p d'],
  ],
  ['other tags', '<div class="x"><span>a</span> b</div>c', ['p a b|c']],
])('reads %s', (_, text, expected) => {
  expect(parse(text)).toEqual(expected);
});

it.each([
  ['inline code', 'a <code>b()</code> c', ['p a {b()} c']],
  ['spaces in inline code', 'a<code> b </code>c', ['p a{ b }c']],
  ['a code block', 'a<pre>\nb\n  c\n</pre>d', ['p a', 'pre b\n  c', 'p d']],
  ['code in a code block', '<pre><code>a\n b</code></pre>', ['pre a\n b']],
  ['code with several lines', 'a <code>b\n  c</code>', ['p a', 'pre b\n  c']],
  [
    'line breaks in code',
    '<code>a {<br>\n  b\n<br>}<br><br>c</code>',
    ['pre a {\n  b\n}\n\nc'],
  ],
  ['tags in code', '<code><b>a</b> <div></code>', ['p {a <div>}']],
  ['empty code', 'a<code></code><pre>\n</pre>', ['p a']],
  [
    'code that names a start tag and an end tag',
    'from <code><div></code> to <code></div></code>',
    ['p from {<div>} to {</div>}'],
  ],
])('reads %s', (_, text, expected) => {
  expect(parse(text)).toEqual(expected);
});

it.each([
  [
    '<a href="https://a.test/?b=1&amp;c=2">x</a>',
    'p (https://a.test/?b=1&c=2: x)',
  ],
  ["<a class='y' href='http://a.test'>x</a>", 'p (http://a.test: x)'],
  ['<a href=https://a.test>x</a>', 'p (https://a.test: x)'],
  [
    '<a href="https://a.test">x <a href="https://b.test">y</a></a>',
    'p (https://a.test: x y)',
  ],
  ['<a href="javascript:alert(1)">x</a>', 'p x'],
  ['<a href="java&#115;cript:alert(1)">x</a>', 'p x'],
  ['<a href=" data:text/html,x">x</a>', 'p x'],
  ['<a href="mailto:a@b.test">x</a>', 'p x'],
  ['<a href="/local">x</a>', 'p x'],
  ['<a href="//a.test">x</a>', 'p x'],
  ['<a name="y">x</a>', 'p x'],
])('links only to http and https: %s', (text, expected) => {
  expect(parse(text)).toEqual([expected]);
});

it.each([
  ['&amp;&lt;b&gt;&quot;&apos;&#39;&#x27;', `&<b>"'''`],
  ['a&nbsp;b', 'a\u00a0b'],
  ['&#8212;&#x1F600;', '\u2014\u{1F600}'],
  ['&amp;lt;', '&lt;'],
  ['R&D &unknown; &#0; &#xD800; &#x110000; &#99999999999;', undefined],
])('decodes entities: %s', (text, expected) => {
  expect(parse(text)).toEqual([`p ${expected ?? text}`]);
});

it.each([
  'a < b and c > d',
  'if (a <b && c> d)',
  'x <',
  '<',
  '<>',
  '</>',
  'peer <dependency> of <MyComponent prop="a" />',
  'elements like <div> or <section>',
  'the <code> tag and the </pre> tag',
  '<b>a',
  'a</b>',
  '<a href="https://a.test',
  '<!-- a -->',
])('keeps text that is not markup: %s', text => {
  expect(parse(text)).toEqual([`p ${text}`]);
});

it('drops a broken tag with attributes, and keeps its text', () => {
  expect(
    parse('a <a href="https://a.test">b <img src="x" onerror="y">c')
  ).toEqual(['p a b c']);
});

it('reads a long text with many open tags fast', () => {
  const text = '<code><b><a href="'.repeat(5000);
  const start = Date.now();
  parseRichText(text);
  parseRichText(`<a${' '.repeat(10000)}`);
  expect(Date.now() - start).toBeLessThan(2000);
});
