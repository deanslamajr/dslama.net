#!/usr/bin/env node
// Fails if a skins/<id>/skin.css breaks the rules of skins/CONTRACT.md
// (sections 5.4 and 10) that static analysis can see.
// Usage: node scripts/check-skin-scope.js [root folder that holds skins/]
/* eslint-disable @typescript-eslint/no-var-requires */
const fs = require('fs');
const path = require('path');
const postcss = require('postcss');

const ALLOWED_AT_RULES = [
  'media',
  'supports',
  'container',
  'font-face',
  'keyframes',
  '-webkit-keyframes',
  'layer',
  'property',
];

// Never hidden from view in any way (contract 5.4, first two rows).
const CONTROLS = [
  'site-title',
  'site-logout',
  'mode-toggle',
  'site-nav',
  'site-nav-link',
  'skin-picker',
  'skin-picker-button',
  'skin-picker-panel',
  'skin-picker-step',
  'skin-picker-link',
];
// The elements that a skin may remove (contract 5.4), with every ornament.
// site-busy shows nothing without a skin (contract 4.1), and
// page-status-detail does not render in production.
const HIDEABLE = [
  'item-found',
  'item-sep',
  'about-picture',
  'about-picture-img',
  'mode-toggle-icon',
  'skin-picker-step-icon',
  'page-keys-switch',
  'page-status-detail',
  'site-busy',
];
// Hideable on the projects page only.
const HIDEABLE_ON_PROJECTS = ['item-meta', 'item-date'];
// May be hidden from view, but stay for screen readers. The skip link too,
// until it has focus.
const VISUALLY_HIDEABLE = [
  'page-title',
  'mode-toggle-label',
  'page-status-text',
  'skin-picker-label',
];
// Every class of contract section 6, without the ornament slots.
const CONTRACT_CLASSES = [
  ...CONTROLS,
  ...HIDEABLE,
  ...HIDEABLE_ON_PROJECTS,
  ...VISUALLY_HIDEABLE,
  'site',
  'skip-link',
  'site-head',
  'site-nav-list',
  'site-nav-item',
  'site-foot',
  'skin-picker-current',
  'skin-picker-step--previous',
  'skin-picker-step--next',
  'skin-picker-step--random',
  'skin-picker-groups',
  'skin-picker-group',
  'skin-picker-era',
  'skin-picker-name',
  'skin-picker-year',
  'skin-picker-list',
  'skin-picker-item',
  'page',
  'page--about',
  'page--posts',
  'page--projects',
  'page--readings',
  'page--not-found',
  'page--error',
  'page-head',
  'page-summary',
  'page-status',
  'page-status--error',
  'page-action',
  'about-links',
  'about-link',
  'about-bio',
  'items',
  'item',
  'item-title',
  'item-link',
  'item-lede',
  'item-text',
  'item-quote',
  'item-subhead',
  'item-meta',
  'item-author',
  'item-publication',
  'item-links',
  'link',
  'visually-hidden',
];
const isOrnament = name => /^ornament(--[a-z-]+)?$/.test(name);
// Grommet's layer, which holds the edit modal, has z-index 20.
const MAX_Z_INDEX = 19;
const PAGE_PROPERTIES =
  /^(background(-[a-z-]+)?|color-scheme|scrollbar-color|scrollbar-width|overflow(-x|-y)?|min-height|--s-.*)$/;
const PSEUDO_ELEMENT = /::|:(before|after|first-line|first-letter)(?![a-z-])/i;
const GENERATED_BOX = /::?(before|after)(?![a-z-])/i;

// Replaces every attribute selector with [n], so that the text of a string
// never counts as a class, an id or a combinator.
const maskAttributes = selector => {
  const attributes = [];
  const bare = selector.replace(
    /\[(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\]"'])*\]/g,
    attribute => `[${attributes.push(attribute) - 1}]`
  );
  return { bare, attributes };
};

// Splits a masked selector into compounds and the combinator before each.
const splitCompounds = bare => {
  const compounds = [];
  let text = '';
  let combinator = '';
  let depth = 0;
  for (const char of bare.trim()) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (depth === 0 && /[\s>+~]/.test(char)) {
      if (text) compounds.push({ text, combinator });
      if (text) combinator = ' ';
      text = '';
      if (!/\s/.test(char)) combinator = char;
    } else {
      text += char;
    }
  }
  if (text) compounds.push({ text, combinator });
  return compounds;
};

// Removes :name(...) with its arguments, for each of the names.
const dropPseudo = (compound, names) => {
  let result = '';
  let depth = 0;
  for (let index = 0; index < compound.length; index += 1) {
    const match =
      depth === 0 &&
      compound.slice(index).match(new RegExp(`^:(${names})\\(`, 'i'));
    if (match) {
      depth = 1;
      index += match[0].length - 1;
    } else if (depth > 0) {
      if (compound[index] === '(') depth += 1;
      if (compound[index] === ')') depth -= 1;
    } else {
      result += compound[index];
    }
  }
  return result;
};

const classesOf = text =>
  Array.from(text.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g), match => match[1]);

// Whether a compound can only match .site or something inside it.
const isAnchored = compound => {
  const own = dropPseudo(compound, 'not|has');
  const outside = dropPseudo(own, '[a-z-]+');
  if (classesOf(outside).length || /#main(?![\w-])/.test(outside)) return true;
  const list = own.match(/^:(is|where)\((.*)\)/i);
  return Boolean(list) && postcss.list.comma(list[2]).every(isAnchored);
};

// Whether the compounds of a selector end at html or body.
const stylesPage = compounds =>
  /^html(?![\w-])/i.test(compounds[0].text) &&
  (compounds.length === 1 ||
    (compounds.length === 2 && /^body(?![\w-])/i.test(compounds[1].text)));

const prefixOf = id => `html[data-skin="${id}"]`;

// The problems of one selector of a rule.
const checkSelector = (selector, id) => {
  const problems = [];
  const prefix = prefixOf(id);
  const rest = selector.slice(prefix.length);
  if (!selector.startsWith(prefix) || !/^($|[\s>+~[:.#])/.test(rest)) {
    problems.push(`does not start with ${prefix}`);
  }

  const { bare, attributes } = maskAttributes(selector);
  const classes = classesOf(bare);
  if (bare.includes('\\')) problems.push('uses a backslash escape');
  classes
    .filter(name => !CONTRACT_CLASSES.includes(name) && !isOrnament(name))
    .filter(name => !/^sc-|-sc-|Styled|^grommet/i.test(name))
    .forEach(name => problems.push(`names .${name}, not a contract class`));
  if (
    classes.some(name => /^sc-|-sc-|Styled|^grommet/i.test(name)) ||
    attributes.some(attribute => /^\[\s*class/i.test(attribute))
  ) {
    problems.push('names a Grommet or styled-components class');
  }
  if (/#__next(?![\w-])/.test(bare)) {
    problems.push("selects Next's root element #__next");
  } else if (
    Array.from(bare.matchAll(/#([_a-zA-Z-][\w-]*)/g)).some(m => m[1] !== 'main')
  ) {
    problems.push('uses an id other than #main');
  }
  if (attributes.some(a => /^\[\s*id\b/i.test(a))) {
    problems.push('selects by the id attribute');
  }
  if (
    attributes.some(a =>
      /role\s*[~|^$*]?=\s*["']?(alert)?dialog|^\[\s*(aria-modal|data-g-)/i.test(
        a
      )
    )
  ) {
    problems.push('selects a modal or portal container');
  }
  if (bare.includes('*')) problems.push('uses the universal selector *');
  if (/(^|[\s>+~(,|])div(?![\w-])/i.test(bare)) {
    problems.push('uses the div element selector');
  }

  const compounds = splitCompounds(bare);
  if (
    stylesPage(compounds) &&
    GENERATED_BOX.test(compounds[compounds.length - 1].text)
  ) {
    problems.push('generates a box on html or body');
  }
  compounds.forEach((compound, index) => {
    const before = compounds[index - 1];
    if (!before) return;
    const isBody = /^body(?![\w-])/i.test(before.text);
    if (isBody && compound.combinator === '>') {
      problems.push('uses a child combinator between body and .site');
    }
    if (
      /[+~]/.test(compound.combinator) &&
      (index === 1 || isBody || classesOf(before.text).includes('site'))
    ) {
      problems.push('reaches a sibling of the site root');
    }
  });
  const inner = compounds.slice(1);
  if (inner.length && /^body(?![\w-])/i.test(inner[0].text)) inner.shift();
  if (inner.length && !isAnchored(inner[0].text)) {
    problems.push('does not name .site or an element inside it');
  }
  return problems;
};

// What a selector styles: the page (html or body), or an element.
const subjectOf = selector => {
  const { bare, attributes } = maskAttributes(selector);
  const compounds = splitCompounds(bare);
  const last = compounds[compounds.length - 1];
  if (!last) return null;
  const isPage = stylesPage(compounds);
  // A generated box on the page is refused as a selector.
  if (PSEUDO_ELEMENT.test(last.text)) {
    return isPage && !GENERATED_BOX.test(last.text) ? { isPage } : null;
  }
  const text = dropPseudo(last.text, 'not|has');
  const type = (text.match(/^[a-z][a-z0-9-]*/i) || [''])[0].toLowerCase();
  const own = Array.from(
    text.matchAll(/\[(\d+)\]/g),
    match => attributes[match[1]]
  );
  return {
    isPage,
    classes: classesOf(text),
    type,
    focused: /:focus/i.test(text),
    navLink: own.some(a => /data-kind\s*=\s*["']?(nav|skin)/.test(a)),
    onProjects:
      classesOf(bare).includes('page--projects') ||
      attributes.some(a => /data-page\s*=\s*["']?projects/.test(a)),
  };
};

// Whether a value holds a length that moves a box off the screen.
const isFarAway = value =>
  Array.from(value.matchAll(/(-?(?:\d*\.)?\d+)(px|r?em|ch|%|v[a-z]+)/g)).some(
    ([, number, unit]) => {
      let limit = 100;
      if (unit === 'px') limit = 200;
      if (/^(r?em|ch)$/.test(unit)) limit = 20;
      return Number(number) <= -limit || Number(number) >= limit * 10;
    }
  );

// Whether a clip-path leaves nothing of the box.
const clipsAway = value =>
  (/inset\(/.test(value) && /(^|[^\d.])([5-9]\d|100)(\.\d+)?%/.test(value)) ||
  /(circle|ellipse)\(\s*0(?![.\d])/.test(value) ||
  /polygon\(([\s,]|0(px|%)?(?![.\d]))*\)/.test(value);

const ZERO = /^-?0*\.?0+([a-z]+|%)?$/;

// Takes the element away, for screen readers too.
const removes = (property, value) =>
  (property === 'display' && value === 'none') ||
  (property === 'visibility' && /^(hidden|collapse)$/.test(value)) ||
  (property === 'content-visibility' && value === 'hidden') ||
  (/^(display|visibility|content-visibility)$/.test(property) &&
    value.includes('var('));

// Takes the element out of view, or out of reach of the pointer.
// `clipped` tells that the same rule hides the overflow.
const conceals = (property, value, clipped) => {
  if (property === 'opacity') return ZERO.test(value) || value.includes('var(');
  if (property === 'pointer-events') {
    return value === 'none' || value.includes('var(');
  }
  if (
    /^(left|right|top|bottom|inset(-[a-z-]+)?|margin(-[a-z-]+)?|text-indent|translate|transform)$/.test(
      property
    )
  ) {
    return (
      isFarAway(value) ||
      (property === 'text-indent' && /^100%/.test(value)) ||
      (property === 'transform' && /scale[xy3d]*\(\s*0(?![.\d])/.test(value))
    );
  }
  if (property === 'scale') return ZERO.test(value.split(/\s+/)[0]);
  if (property === 'clip') return value !== 'auto';
  if (property === 'clip-path') return clipsAway(value);
  if (property === 'font-size') return ZERO.test(value);
  if (property === 'font') return /(^|\s)0([a-z]+|%)?(\s|\/)/.test(value);
  if (/^(max-)?(width|height|inline-size|block-size)$/.test(property)) {
    return clipped && /^(0*\.?0+([a-z]+|%)?|1px)$/.test(value);
  }
  return false;
};

const checkHiding = (subject, property, value, clipped) => {
  const gone = removes(property, value);
  if (!gone && !conceals(property, value, clipped)) return null;

  const { classes, type, navLink, focused, onProjects } = subject;
  const hideable = name =>
    isOrnament(name) ||
    HIDEABLE.includes(name) ||
    (onProjects && HIDEABLE_ON_PROJECTS.includes(name));
  const unseen = name =>
    !gone &&
    (VISUALLY_HIDEABLE.includes(name) || (name === 'skip-link' && !focused));
  const control = classes.find(name => CONTROLS.includes(name));
  const kept = classes.find(name => !hideable(name) && !unseen(name));
  if (!control && !navLink && !kept && classes.length) return null;

  let target = 'an element selected without a class';
  if (type) target = `the ${type} elements`;
  if (kept) target = `.${kept}`;
  if (navLink) target = 'a navigation link';
  if (control) target = `.${control}`;
  return `${property}: ${value} hides ${target}`;
};

// Whether a z-index can put a box over the edit modal.
const coversModal = value =>
  !/^(auto|inherit|initial|unset|revert)$/.test(value) &&
  !(/^[+-]?\d+$/.test(value) && Number(value) <= MAX_Z_INDEX);

const unquote = text => text.trim().replace(/^(["'])(.*)\1$/, '$2');

// url() targets, and the plain strings of image-set().
const urlsIn = value => {
  const urls = Array.from(
    value.matchAll(/url\(\s*("[^"]*"|'[^']*'|[^)]*)\s*\)/gi),
    match => unquote(match[1])
  );
  if (/image-set\(/i.test(value)) {
    const stripped = value.replace(/(url|type)\([^)]*\)/gi, '');
    // Array.from: Jest compiles to ES5, where for-of skips an iterator.
    const strings = Array.from(stripped.matchAll(/"([^"]*)"|'([^']*)'/g));
    urls.push(...strings.map(match => match[1] ?? match[2]));
  }
  return urls;
};

const isAllowedUrl = (url, skinDir) => {
  if (/^data:/i.test(url)) return true;
  if (/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(url) || url.includes('\\')) {
    return false;
  }
  let file = url.split(/[?#]/)[0];
  try {
    file = decodeURIComponent(file);
  } catch (error) {
    return false;
  }
  const assets = path.join(skinDir, 'assets') + path.sep;
  return path.resolve(skinDir, file).startsWith(assets);
};

const ancestorsOf = node => {
  const ancestors = [];
  for (let up = node.parent; up && up.type !== 'root'; up = up.parent) {
    ancestors.push(up);
  }
  return ancestors;
};
const isKeyframes = node =>
  node.type === 'atrule' && /keyframes$/i.test(node.name);

// Problems of one stylesheet, as { line, message }.
const checkStylesheet = (css, id, skinDir) => {
  const problems = [];
  const report = (node, message) =>
    problems.push({ line: node.source.start.line, message });
  let root;
  try {
    root = postcss.parse(css);
  } catch (error) {
    return [{ line: error.line || 1, message: `CSS error: ${error.reason}` }];
  }

  root.walkAtRules(rule => {
    const name = rule.name.toLowerCase();
    if (!ALLOWED_AT_RULES.includes(name)) {
      report(rule, `@${name} is not allowed`);
      return;
    }
    if (isKeyframes(rule) && !unquote(rule.params).startsWith(`${id}-`)) {
      report(rule, `@keyframes name must start with ${id}-`);
    }
    if (name === 'font-face') {
      const family = (rule.nodes || []).find(
        node => node.prop && node.prop.toLowerCase() === 'font-family'
      );
      if (!family || !unquote(family.value).startsWith(`${id}-`)) {
        report(family || rule, `@font-face family must start with ${id}-`);
      }
    }
    if (
      name === 'layer' &&
      postcss.list
        .comma(rule.params)
        .some(layer => layer && !layer.startsWith(`${id}-`))
    ) {
      report(rule, `@layer name must start with ${id}-`);
    }
    if (name === 'property' && !rule.params.startsWith('--s-')) {
      report(rule, '@property name must start with --s-');
    }
  });

  root.walkRules(rule => {
    const ancestors = ancestorsOf(rule);
    if (ancestors.some(isKeyframes)) return;
    if (ancestors.some(node => node.type === 'rule')) {
      report(rule, `"${rule.selector}": nested rules are not allowed`);
      return;
    }
    rule.selectors.forEach(selector => {
      checkSelector(selector, id).forEach(problem =>
        report(rule, `"${selector.replace(/\s+/g, ' ')}" ${problem}`)
      );
    });
  });

  root.walkDecls(decl => {
    const unquoted = decl.value.replace(
      /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,
      '""'
    );
    if (decl.prop.includes('\\') || unquoted.includes('\\')) {
      report(decl, `${decl.prop}: a backslash escape outside a string`);
    }
    urlsIn(decl.value)
      .filter(url => !isAllowedUrl(url, skinDir))
      .forEach(url =>
        report(decl, `url(${url}) is outside the skin's assets/ folder`)
      );
    const ancestors = ancestorsOf(decl);
    const rule = ancestors.find(node => node.type === 'rule');
    const zIndex =
      decl.prop.toLowerCase() === 'z-index' && decl.value.trim().toLowerCase();
    const onSkipLink =
      rule &&
      rule.selectors.every(selector => /\.skip-link(?![\w-])/.test(selector));
    if (zIndex && !onSkipLink && coversModal(zIndex)) {
      report(decl, `z-index: ${zIndex} can cover the edit modal (at most 19)`);
    }
    if (ancestors.some(isKeyframes)) return;
    if (
      decl.important &&
      !ancestors.some(
        node =>
          node.name === 'media' &&
          node.params.includes('prefers-reduced-motion')
      )
    ) {
      report(decl, '!important is only allowed for prefers-reduced-motion');
    }
    if (!rule) return;
    const property = decl.prop.startsWith('--')
      ? decl.prop
      : decl.prop.toLowerCase();
    const value = decl.value.trim().toLowerCase();
    const clipped = rule.nodes.some(
      node =>
        /^overflow(-x|-y)?$/i.test(node.prop) && /hidden|clip/i.test(node.value)
    );
    rule.selectors.forEach(selector => {
      const subject = subjectOf(selector);
      if (!subject) return;
      if (subject.isPage) {
        if (!PAGE_PROPERTIES.test(property)) {
          report(decl, `${property} is not allowed on html or body`);
        }
        return;
      }
      const hidden = checkHiding(subject, property, value, clipped);
      if (hidden) report(decl, hidden);
    });
  });

  return problems.sort((a, b) => a.line - b.line);
};

// Checks every skins/<id>/skin.css under the root folder.
const checkSkins = rootDir => {
  const skinsDir = path.join(rootDir, 'skins');
  const ids = fs.existsSync(skinsDir)
    ? fs
        .readdirSync(skinsDir, { withFileTypes: true })
        .filter(entry => entry.isDirectory())
        .map(entry => entry.name)
        .sort()
    : [];
  const files = [];
  const problems = [];
  ids.forEach(id => {
    const skinDir = path.join(skinsDir, id);
    const file = path.join(skinDir, 'skin.css');
    if (!fs.existsSync(file)) return;
    files.push(file);
    checkStylesheet(fs.readFileSync(file, 'utf8'), id, skinDir).forEach(
      ({ line, message }) =>
        problems.push(`${path.relative(rootDir, file)}:${line}: ${message}`)
    );
  });
  return { count: files.length, problems };
};

const main = () => {
  const rootDir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const { count, problems } = checkSkins(rootDir);
  if (problems.length) {
    problems.forEach(problem => console.error(problem));
    process.exit(1);
  }
  console.log(`${count} skin stylesheets, all in scope`);
};

if (require.main === module) main();

module.exports = { checkSkins };
