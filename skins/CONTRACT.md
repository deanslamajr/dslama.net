# Skin contract, version 1

This file is the single source for two kinds of work.

- A builder uses it to render the public site as plain semantic React markup, without Grommet. The public site is the four pages, the navbar, the footer, the 404 page, the error page, and the loading and error states.
- A skin author uses it to write one `skin.css` per skin. A skin has no markup and no JavaScript of its own.

If the code and this file disagree, this file is right and the code has a defect. A change to this file follows section 12.

Contents: 1 Terms and rules of reading. 2 The site shell. 3 The pages. 4 States, 404 and error. 5 Controls. 6 Class names. 7 Data hooks. 8 Ornaments. 9 `base.css`. 10 Skin files and scoping. 11 Accessibility. 12 Versioning. 13 Stress check. 14 Changelog.

## 1. Terms and rules of reading

- Shell: everything in `.site` that is the same on every page (head, nav, footer).
- Page: the `main.page` element and its content.
- Item: one post, one project or one reading. It is an `li.item`.
- Hook: a class name, an attribute or a custom property that this file promises to a skin.
- Ornament: an empty `span.ornament`. It has no meaning. A skin draws on it or leaves it hidden.

Rules for the HTML blocks in this file:

- Each block shows the exact tree. Element names, class names, attribute names and the order of children are part of the contract.
- Text in a block is sample text. `…` stands for real content.
- A line marked `<!-- if … -->` renders only under that condition. When a field is an empty string, its element does not render. An empty element never renders, except an ornament.
- The builder adds no other element, wrapper or class inside `.site`. No element in `.site` carries a Grommet class or a styled-components class.
- The values of `style` attributes in the blocks are only the custom properties of section 7. The markup has no other inline style.

## 2. The site shell

```html
<html lang="en" data-skin="house" data-mode="light" data-modes="2" data-look="default">
  <head>…</head>
  <body>
    <!-- the Next.js root element is here. It is not part of the contract. -->
    <div class="site" data-page="posts" data-title="dean slama" data-build-date="2027-01-01" style='--build-date:"Friday, 1 January 2027";--build-volume:"XXVII";--build-number:"1"'>
      <a class="skip-link" href="#main">Skip to content</a>
      <span class="ornament ornament--site-top" aria-hidden="true" data-title="dean slama"></span>

      <header class="site-head">
        <button type="button" class="site-title" data-title="dean slama" aria-haspopup="dialog">dean slama</button>
        <!-- if an account is logged in (known only in the browser) -->
        <button type="button" class="site-logout" aria-label="log out dean">logout</button>
        <!-- if the active skin declares both modes -->
        <button type="button" class="mode-toggle" data-target="dark" aria-label="switch to dark mode">
          <span class="mode-toggle-icon" aria-hidden="true"></span>
          <span class="mode-toggle-label">dark</span>
        </button>
        <nav class="site-nav" aria-label="pages">
          <ul class="site-nav-list" data-count="4" style="--n:4">
            <li class="site-nav-item" style="--i:0"><a class="site-nav-link" href="/" data-kind="nav" data-page="about">about</a></li>
            <li class="site-nav-item" style="--i:1"><a class="site-nav-link" href="/posts" data-kind="nav" data-page="posts" aria-current="page">posts</a></li>
            <li class="site-nav-item" style="--i:2"><a class="site-nav-link" href="/projects" data-kind="nav" data-page="projects">projects</a></li>
            <li class="site-nav-item" style="--i:3"><a class="site-nav-link" href="/readings" data-kind="nav" data-page="readings">readings</a></li>
          </ul>
        </nav>
        <span class="ornament ornament--head" aria-hidden="true" data-title="dean slama"></span>
      </header>

      <main class="page page--posts" id="main" tabindex="-1" data-page="posts" data-state="ready">
        …
      </main>

      <footer class="site-foot">
        <span class="ornament ornament--foot" aria-hidden="true" data-title="dean slama"></span>
        <nav class="skin-picker" aria-label="skins">
          <!-- the picker slot. It is empty while the picker is off. -->
          <!-- the three step buttons render only if the build holds more than one skin -->
          <button type="button" class="skin-picker-step skin-picker-step--previous" aria-label="previous skin"><span class="skin-picker-step-icon" aria-hidden="true">←</span></button>
          <button type="button" class="skin-picker-button" popovertarget="skin-picker-panel"><span class="skin-picker-label">skin</span> <span class="skin-picker-current">House</span></button>
          <button type="button" class="skin-picker-step skin-picker-step--next" aria-label="next skin"><span class="skin-picker-step-icon" aria-hidden="true">→</span></button>
          <button type="button" class="skin-picker-step skin-picker-step--random" aria-label="random skin"><span class="skin-picker-step-icon" aria-hidden="true">⇄</span></button>
          <div class="skin-picker-panel" id="skin-picker-panel" popover="auto">
            <!-- the place for a later filter field -->
            <div class="skin-picker-groups">
              <!-- the house skin: a group without a heading -->
              <div class="skin-picker-group">
                <ul class="skin-picker-list" data-count="1" style="--n:1">
                  <li class="skin-picker-item" data-era="House" data-year="2026" style="--i:0"><a class="skin-picker-link" href="?skin=house" data-kind="skin" data-skin-id="house" aria-current="true"><span class="skin-picker-name">House</span> <span class="skin-picker-year">2026</span></a></li>
                </ul>
              </div>
              <div class="skin-picker-group" data-era="Before the web">
                <p class="skin-picker-era" id="skin-picker-era-1">Before the web</p>
                <ul class="skin-picker-list" data-count="1" aria-labelledby="skin-picker-era-1" style="--n:1">
                  <li class="skin-picker-item" data-era="Before the web" data-year="1983" style="--i:0"><a class="skin-picker-link" href="?skin=terminal" data-kind="skin" data-skin-id="terminal"><span class="skin-picker-name">Phosphor terminal</span> <span class="skin-picker-year">1983</span></a></li>
                </ul>
              </div>
              …
            </div>
            <button type="button" class="page-keys-switch">keys 1 to 4 open the pages: on</button>
          </div>
        </nav>
      </footer>

      <!-- only while a route change is in progress -->
      <div class="site-busy" role="status">
        <span class="visually-hidden">Loading page</span>
        <span class="ornament ornament--busy" aria-hidden="true"></span>
      </div>

      <span class="ornament ornament--site-bottom" aria-hidden="true" data-title="dean slama"></span>
    </div>
    <!-- portals: the edit modal, the login modal and other overlays render here, outside .site -->
  </body>
</html>
```

Notes on the shell:

- `data-skin` holds the id of the active skin. `data-mode` holds `light` or `dark`. `data-modes` holds the number of modes that the active skin declares. All three are present before the first paint. When the active skin declares one mode, `data-mode` holds that mode.
- `data-look` holds `default` or `alternate`, and it is present before the first paint too. Section 5.2 says what it is for.
- Next.js puts its root element between `body` and `.site`. A skin never selects it and never uses a child combinator (`>`) between `body` and `.site`.
- `data-page` on `.site` repeats `data-page` of `main`, so that a skin can style the head and the footer per page.
- `data-build-date` and the three `--build-` properties hold the day of the build as an edition of a newspaper (section 7.5).
- The nav is always the same list of four links, at every width. There is no menu button, because a menu needs behavior. A skin lays the four links out so that they fit a 390 px screen.
- The link of the current page has `aria-current="page"`. No other class marks it.
- The DOM order in the head is title, logout, mode toggle, nav, ornament. This is the tab order.
- `.site-foot` always renders. While the picker is off, `nav.skin-picker` renders with no children, and the footer holds only its ornament. The footer is then not a bar (section 2.1).
- In the picker, the link of the active skin has `aria-current="true"`. The link text is the `name` and the `year` from `skin.json`.
- The `/login` page does not render `.site`. Skins do not apply to it.

### 2.1 The two bars

The head and the footer stay on screen while the page scrolls, in every skin, also where that is not authentic for the era. A visitor must never scroll to the end of a long page to reach the footer.

- At every scroll position and at every width from 320 px, these controls are on screen and nothing covers them: the four nav links, the mode toggle (if the skin has two modes), the picker button and the three step buttons.
- `base.css` makes both bars sticky: `.site-head` with `top: 0` and `.site-foot` with `bottom: 0`, both with `z-index: 5`. A skin that sets another `position` on one of them, or `overflow` other than `visible` or `clip` on `.site` or `body`, breaks this. If an element in the head needs a positioned parent, `sticky` is one.
- A sticky element stays inside the box of its parent, and in a grid inside its grid area. Both bars are thus full rows of `.site`, not cells next to the page.
- A bar has an opaque background of its own, because the page scrolls under it. `base.css` blurs what is behind a bar only as a fallback. A bar with its own background sets `backdrop-filter: none`, because the blur costs time on a phone and changes how the text of the bar is drawn.
- A tall head (a masthead) can let its tall part scroll away and keep a compact bar: a sticky head with a negative `top`, as large as the part that goes. The nav links and the mode toggle are in the part that stays. The site title and the logout button can go. If the title or the logout button can go, the skin brings the whole head back while one of them has keyboard focus: `.site-head:has(.site-title:focus-visible, .site-logout:focus-visible) { top: 0 }`. Without this rule, the focus is on an element that is off screen.
- `--s-head-height` and `--s-foot-height` hold the heights of the two bars as they stay on screen. A skin sets both on `html[data-skin="<id>"]`, in `rem`, and again in a media query if a bar wraps to more rows. `base.css` uses them for `scroll-padding-top` and `scroll-padding-bottom`, so that an element that takes focus never sits under a bar, and for the size of the picker panel. A value that is a little too large is harmless. A value that is too small hides focused links.
- Both bars together cover no more than a third of the height of a 390 by 844 screen (section 11, rule 7). The target is a quarter.
- The footer is a bar only while it holds the picker button. `base.css` tests this with `.site-foot:has(.skin-picker-button)`. While the picker is off, the footer is in the normal flow at the end of the page, so no empty strip stays on screen. A skin puts its bar look on the same selector. A skin that has its own content for the bar, such as a status line, can keep it sticky in both cases.
- `ornament--foot` is inside the bar. It either fits in the thin bar or stays hidden. Decoration that needs more room goes on `ornament--page-bottom` or `ornament--site-bottom`. Both are in the normal flow at the end of the page, outside the bar.

### 2.2 The skin picker

- `button.skin-picker-button` shows the name of the active skin and opens the panel. `.skin-picker-label` holds the word `skin`, and `.skin-picker-current` holds the name.
- `.skin-picker-panel` holds the list. It is a native popover and closed by default. The button, Escape and a click outside the panel work without script. The choice of a skin closes the panel and puts the focus back on the button. The panel also closes when the focus leaves the picker.
- The open panel is in the top layer of the browser, above every `z-index`. `base.css` puts it on top of the footer bar, limits its height to the space between the two bars, and lets it scroll inside. A skin sets its width, side, colors and border. It lays out the list for up to 99 skins.
- The panel groups the skins by `era`. The house skin is pinned at the top, in a group without a heading and without `data-era`. The other eras follow in time order, by the lowest `year` of their skins. Inside an era, the order is by `year`, then by name. Each group is a labelled `ul`: the heading is a `p`, not an `h2`, so that the footer adds nothing to the outline of the page.
- `.skin-picker-groups` holds all groups. A skin lays out the groups there, for example as columns. The panel itself stays free for a filter field above the groups, which comes when the list is longer. Below the groups is the switch for the page keys (section 5.5).
- `button.skin-picker-step` is one of three buttons: `--previous`, `--next` and `--random`. Previous and next walk the order of the panel and wrap around. Random never picks the active skin. They do not open the panel, and they need JavaScript: without it they are on the page and do nothing. The list in the panel works without JavaScript. If the build holds one skin, they do not render.
- `.skin-picker-step-icon` holds a plain text sign (`←`, `→`, `⇄`). A skin can hide it and draw its own sign on the button or on its pseudo-elements. The name of the button is its `aria-label`.
- A change of the skin keeps the reader at the same text: the item in the middle of the screen stays there.
- The picker is one row at every width. `base.css` makes `.skin-picker` a flex row, and `.skin-picker-current` gets shorter with an ellipsis before anything wraps. A skin that sets another `display` on `.skin-picker` or on the button keeps both properties. A sign after the name goes on `.skin-picker-button::after`, because the ellipsis cuts off `.skin-picker-current::after`.
- To style the open state, use `.skin-picker-panel:popover-open`. For the button in the open state, use `.skin-picker:has(.skin-picker-panel:popover-open) .skin-picker-button`.
- A skin can set `display` on the panel. `base.css` keeps the closed panel hidden with `!important`.
- `data-era` and `data-year` on each item come from `skin.json`.

## 3. The pages

Every page is one `main` element with the same frame:

```html
<main class="page page--<page>" id="main" tabindex="-1" data-page="<page>" data-state="ready">
  <span class="ornament ornament--page-top" aria-hidden="true"></span>
  <header class="page-head">
    <h1 class="page-title">…</h1>
    <p class="page-summary">…</p>
  </header>
  … the page body …
  <span class="ornament ornament--page-bottom" aria-hidden="true"></span>
</main>
```

`<page>` is one of `about`, `posts`, `projects`, `readings`, `not-found`, `error`. The `h1` text of the four content pages is the page name in lower case: `about`, `posts`, `projects`, `readings`. The house skin hides this `h1` from view (section 11 gives the method), as the site does today.

### 3.1 About

Data: `title`, `pictureURL`, `links` (each with `name` and `url`) and `bio` (Markdown).

```html
<main class="page page--about" id="main" tabindex="-1" data-page="about" data-state="ready">
  <span class="ornament ornament--page-top" aria-hidden="true"></span>
  <header class="page-head">
    <h1 class="page-title">about</h1>
    <p class="page-summary">Software engineer in Portland</p>
  </header>
  <!-- if pictureURL passes the URL rules -->
  <div class="about-picture" style="--picture:url('https://example.org/me.jpg')">
    <img class="about-picture-img" src="https://example.org/me.jpg" alt="" loading="lazy" decoding="async">
  </div>
  <!-- if there is at least one link -->
  <ul class="about-links" data-count="3" style="--n:3">
    <li class="about-link" style="--i:0"><a class="link" href="https://example.org/dean" data-kind="profile" data-host="example.org" target="_blank" rel="noopener noreferrer">code</a></li>
    …
  </ul>
  <div class="about-bio">
    <p>First paragraph of the bio, from Markdown.</p>
    <p>Second paragraph with <a href="https://example.org" target="_blank" rel="noopener noreferrer">a link</a>.</p>
  </div>
  <span class="ornament ornament--page-bottom" aria-hidden="true"></span>
</main>
```

- `p.page-summary` holds the `title` field of the about page.
- The picture has no description in the data, so `alt` is empty and the picture is decorative. `--picture` holds the same URL as a CSS `url()` value. A skin can use it as a background, more than once and with blend modes. A skin that uses `--picture` hides the `img`.
- `.about-bio` holds the output of the Markdown renderer. Its elements have no classes. A skin styles them by element name under `.about-bio`. The possible elements are:
  - text: `p`, `a`, `strong`, `em`, `del`, `code`, `pre`, `blockquote`, `hr`
  - lists: `ul`, `ol`, `li`
  - headings: `h2` to `h6`
  - `img`, and `table` with its parts
- A Markdown heading renders one level down (`#` becomes `h2`), so that the page keeps one `h1`.

### 3.2 Posts

Data per post: `title`, `url`, `snippet`, `originalPublishDate`. Page data: `summary`.

```html
<main class="page page--posts" id="main" tabindex="-1" data-page="posts" data-state="ready">
  <span class="ornament ornament--page-top" aria-hidden="true"></span>
  <header class="page-head">
    <h1 class="page-title">posts</h1>
    <p class="page-summary">Things I wrote.</p>
  </header>
  <ol class="items" data-count="9" data-latest="4 March 2021" style="--n:9">
    <li class="item" data-year="2021" data-month="03" data-first-of-year data-length="medium" style="--i:0">
      <span class="ornament ornament--item-top" aria-hidden="true"></span>
      <h2 class="item-title"><a class="item-link" href="https://example.org/post" data-kind="post" data-host="example.org" target="_blank" rel="noopener noreferrer">The post title</a></h2>
      <p class="item-text">The snippet of the post.</p>
      <p class="item-meta"><time class="item-date" datetime="2021-03-04">4 March 2021</time></p>
      <span class="ornament ornament--item-bottom" aria-hidden="true"></span>
    </li>
    …
  </ol>
  <span class="ornament ornament--page-bottom" aria-hidden="true"></span>
</main>
```

### 3.3 Projects

Data per project: `name`, `appUrl`, `sourceUrl`, `description`, `summary`, `originalPublishDate`. Page data: `summary`.

```html
<main class="page page--projects" id="main" tabindex="-1" data-page="projects" data-state="ready">
  <span class="ornament ornament--page-top" aria-hidden="true"></span>
  <header class="page-head">
    <h1 class="page-title">projects</h1>
    <p class="page-summary">Things I built.</p>
  </header>
  <ol class="items" data-count="2" data-latest="12 June 2020" style="--n:2">
    <li class="item" data-year="2020" data-month="06" data-first-of-year data-length="long" style="--i:0">
      <span class="ornament ornament--item-top" aria-hidden="true"></span>
      <h2 class="item-title"><a class="item-link" href="https://app.example.org" data-kind="app" data-host="app.example.org" target="_blank" rel="noopener noreferrer">Project name</a></h2>
      <p class="item-lede">The one-line description.</p>
      <div class="item-text"><p>The longer summary of the project.</p></div>
      <p class="item-meta"><time class="item-date" datetime="2020-06-12">12 June 2020</time></p>
      <!-- if sourceUrl is not empty -->
      <p class="item-links"><a class="link" href="https://example.org/repo" data-kind="source" data-host="example.org" target="_blank" rel="noopener noreferrer">source</a></p>
      <span class="ornament ornament--item-bottom" aria-hidden="true"></span>
    </li>
    …
  </ol>
  <span class="ornament ornament--page-bottom" aria-hidden="true"></span>
</main>
```

The site does not show the project date today. It is in the markup so that a skin can show it. The house skin hides it.

### 3.4 Readings

Data per reading: `title`, `url`, `quote`, `author`, `publication`, `publishDate`, `foundDate`. Page data: `summary`.

```html
<main class="page page--readings" id="main" tabindex="-1" data-page="readings" data-state="ready">
  <span class="ornament ornament--page-top" aria-hidden="true"></span>
  <header class="page-head">
    <h1 class="page-title">readings</h1>
    <p class="page-summary">Things I read.</p>
  </header>
  <ol class="items" data-count="81" data-latest="2 May 2022" style="--n:81">
    <li class="item" data-year="2022" data-month="05" data-first-of-year data-length="short" style="--i:0">
      <span class="ornament ornament--item-top" aria-hidden="true"></span>
      <h2 class="item-title"><a class="item-link" href="https://example.org/article" data-kind="reading" data-host="example.org" target="_blank" rel="noopener noreferrer">The article title</a></h2>
      <blockquote class="item-text item-quote" cite="https://example.org/article"><p>The quote from the article.</p></blockquote>
      <p class="item-meta">
        <span class="item-author">Ada Writer</span>
        <span class="item-sep"> @ </span>
        <span class="item-publication">Example Review</span>
        <time class="item-date" datetime="2022-05-02">2 May 2022</time>
      </p>
      <p class="item-found">found <time datetime="2022-06-10">10 June 2022</time></p>
      <span class="ornament ornament--item-bottom" aria-hidden="true"></span>
    </li>
    …
  </ol>
  <span class="ornament ornament--page-bottom" aria-hidden="true"></span>
</main>
```

- `time.item-date` holds `publishDate`. `p.item-found` holds `foundDate`.
- If the author and the publication are both present, `.item-sep` renders between them. If one is missing, it does not render. A skin can hide it and write its own separator with `::before`.
- The site does not show the found date today. The house skin hides it.

### 3.5 Rules for every list

- The items keep the order of the API answer. The markup does not sort them. A skin does not assume an order by date.
- An empty list renders as `<ol class="items" data-count="0" style="--n:0"></ol>`.
- If an item has no URL, the `h2.item-title` holds the title as plain text with no `a`. A URL that fails the URL rules of the site counts as no URL.
- When a date is missing or not valid, its `time` does not render, and the item has no `data-year`, `data-month` and `data-first-of-year`.
- Every external link has `target="_blank"` and `rel="noopener noreferrer"`.

### 3.6 The blocks in an item text

The summary of a project and the quote of a reading can hold HTML from an older version of the site. The page never shows it as it is stored. It reads a small set of tags and builds its own elements from them. The stored text does not change. All other fields are plain text, also titles, the snippet of a post and the description of a project.

`div.item-text` and `blockquote.item-text` hold one or more of these blocks, in any order:

```html
<p>Text with <a href="https://example.org/a" data-kind="text" data-host="example.org" target="_blank" rel="noopener noreferrer">a link</a>, <code>inline code</code>, <strong>bold</strong> and <em>italic</em> text.<br>A second line.</p>
<p class="item-subhead"><strong>A heading inside the text</strong></p>
<pre>a block of code
  with its own line breaks</pre>
```

| In the stored text | On the page |
| --- | --- |
| One `<br>` | `br` |
| Two or more `<br>` in a row, `<p>` | A new `p` |
| `<a href>` with an `http` or `https` URL | `a` with no class |
| `<a>` with any other URL | Its text |
| `<code>` on one line | `code` |
| `<pre>`, and `<code>` with more than one line | `pre`. It holds only text |
| `<h1>` to `<h6>` | `p.item-subhead` with one `strong`. It is not a heading, so the outline of the page holds only the item titles |
| `<b>`, `<strong>` | `strong` |
| `<i>`, `<em>` | `em` |
| Any other HTML tag | Its text. A list, a table or a quote starts a new `p`, and a list item or another block tag starts a new line |
| A bare HTML tag without a partner, such as `<div>` in a sentence, and a tag that HTML does not have | The same characters, as text |
| `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&apos;`, `&nbsp;` and numeric entities | The character |

- A skin styles the blocks by element name under `.item-text`, for example `.item-text pre`. It sets the space between the blocks there. A text with one paragraph has one `p`.
- A new line in the stored text stays a new line in the `p`. CSS shows it as a space, or as a line break with `white-space: pre-line`.
- `.item-text::first-letter` works: it finds the first letter of the first block.

## 4. States, 404 and error

`main` always carries `data-state`. Its values are `loading`, `error` and `ready`. `.page-head` with the `h1` renders in every state. `.page-summary` and the page body render only in `ready`.

### 4.1 Loading

A page shows this state while its data loads in the browser.

```html
<main class="page page--posts" id="main" tabindex="-1" data-page="posts" data-state="loading" aria-busy="true">
  <span class="ornament ornament--page-top" aria-hidden="true"></span>
  <header class="page-head">
    <h1 class="page-title">posts</h1>
  </header>
  <p class="page-status" role="status">
    <span class="page-status-text">Loading</span>
    <span class="ornament ornament--status" aria-hidden="true"></span>
  </p>
  <span class="ornament ornament--page-bottom" aria-hidden="true"></span>
</main>
```

A second loading sign is `div.site-busy` in the shell (section 2). It renders while the router changes the route. Its only visible part is `ornament--busy`. With no skin rule, it shows nothing.

### 4.2 Error

If the query of a page fails, the page shows this state.

```html
<main class="page page--posts" id="main" tabindex="-1" data-page="posts" data-state="error">
  <span class="ornament ornament--page-top" aria-hidden="true"></span>
  <header class="page-head">
    <h1 class="page-title">posts</h1>
  </header>
  <p class="page-status page-status--error" role="alert">
    <span class="page-status-text">Something broke.</span>
    <!-- only outside production -->
    <span class="page-status-detail">The error message.</span>
    <span class="ornament ornament--status" aria-hidden="true"></span>
  </p>
  <span class="ornament ornament--page-bottom" aria-hidden="true"></span>
</main>
```

### 4.3 The 404 page

```html
<main class="page page--not-found" id="main" tabindex="-1" data-page="not-found" data-state="ready">
  <span class="ornament ornament--page-top" aria-hidden="true"></span>
  <header class="page-head">
    <h1 class="page-title">Page not found</h1>
  </header>
  <p class="page-action"><a class="link" href="/" data-kind="home">Go to the home page</a></p>
  <span class="ornament ornament--page-bottom" aria-hidden="true"></span>
</main>
```

### 4.4 The error page

Next.js renders this page for a server error or a render error.

```html
<main class="page page--error" id="main" tabindex="-1" data-page="error" data-state="ready" data-status="500">
  <span class="ornament ornament--page-top" aria-hidden="true"></span>
  <header class="page-head">
    <h1 class="page-title">Error 500</h1>
    <p class="page-summary">There was an error while processing this page request.</p>
  </header>
  <p class="page-action"><a class="link" href="/" data-kind="home">Go to the home page</a></p>
  <span class="ornament ornament--page-bottom" aria-hidden="true"></span>
</main>
```

On the 404 page and the error page, no nav link has `aria-current`.

## 5. Controls

### 5.1 The site title

`button.site-title` is the door to the editor. The editor is a public demo, and every visitor can open it.

- It is a real `button`. A click, Enter and Space toggle the edit modal of the current page.
- Its text is the site title, `dean slama`. The text is its accessible name.
- It is not a heading and not a link to the home page.
- In every skin it stays visible and it stays in the tab order. It shows a focus outline. Its hit area is at least 24 by 24 CSS px.
- A skin can restyle it in any way: as a masthead, a prompt, a logo plate. A skin can add a hint that it is clickable or leave it plain.

### 5.2 The night mode toggle

- `button.mode-toggle` switches `data-mode` between `light` and `dark`. `data-target` holds the mode that a click switches to. `.mode-toggle-label` holds the same word as visible text.
- `.mode-toggle-icon` is empty. A skin can draw an icon on it. A skin that draws an icon can hide `.mode-toggle-label` from view with the method in section 11.
- If the active skin declares one mode, the app does not render the toggle. A skin does not handle that case. The HTML from the server holds the toggle until the app starts, so `base.css` hides it while `data-modes` is `1`.
- A skin with both modes never hides the toggle.
- `data-look` on `html` is for a skin whose two modes are not a light and a dark one, such as a green and an amber screen. It is `default` for a visitor who never used the toggle, in a light and in a dark system. Each use of the toggle changes it to the other value, in every skin, together with `data-mode`. Only the toggle changes it: a change of the system setting does not, and neither does a change of the skin. Such a skin styles `html[data-skin="<id>"][data-look="alternate"]` and does not read `data-mode`. A skin with a light and a dark mode ignores `data-look`.
- The browser remembers the look apart from the mode. A visitor who chose a mode before the look existed gets `alternate` if that mode differs from the system setting at the next visit.
- A skin can name its two looks with `looks` in `skin.json`. The toggle then has the accessible name `switch to <name>`, and `.mode-toggle-label` holds the name. Before the app starts, both hold the words for light and dark, so a skin that shows the name in the toggle draws it with `content`.

### 5.3 The logout button

- `button.site-logout` renders only for a logged-in account. Its visible text is `logout`. Its `aria-label` is `log out <username>`.
- A skin never hides it.

### 5.4 What a skin can and cannot do to a control

| Element | Restyle | Hide from view, keep for screen readers | `display:none` |
| --- | --- | --- | --- |
| `.site-title`, `.site-logout`, `.mode-toggle` | yes | no | no |
| `.site-nav` and its links, `.skin-picker`, its buttons, its panel, its links and `.page-keys-switch` | yes | no | no |
| `.skip-link` | yes | yes, until it has focus | no |
| `h1.page-title` | yes | yes | no |
| `.mode-toggle-label`, `.page-status-text` | yes | yes, but the skin must then draw a sign in its place | no |
| `.skin-picker-label` | yes | yes | no |
| `.skin-picker-step-icon` | yes | yes | yes, but the skin must then draw a sign in its place |
| `.item-title`, `.item-link`, `.item-text` and its blocks, `.item-lede`, `.item-author`, `.item-publication`, `.page-summary`, `.about-links`, `.about-bio`, `.link`, `.page-status`, `.page-action` | yes | no | no |
| `time.item-date` on posts and readings | yes | no | no |
| `.item-meta` on projects, `.item-found`, `.item-sep`, `.about-picture`, `.about-picture-img` | yes | yes | yes |
| `.ornament` | yes | not applicable | yes (the default) |

No skin sets `pointer-events: none`, `visibility: hidden`, `opacity: 0` or an off-screen position on a control of the first two rows. The compact head of section 2.1 is the one exception: its tall part scrolls away with the page.

### 5.5 The page keys

The keys 1 to 4 open the about, posts, projects and readings page, in the order of the nav, in every skin. The app does this. A skin needs no rule for it.

- A skin may show the numbers in the nav, for example with a counter on `.site-nav-item`. It must not rely on the keys: each page also has its link, and a phone has no keys.
- A key does nothing while the focus is in a text field, a select or an editable element, while Ctrl, Alt, Meta or Shift is down, while the editor or its login form is open, and while the panel of the skin picker is open. `/login` has no page keys.
- `button.page-keys-switch` is the last child of `.skin-picker-panel`. It turns the keys off and on, and the browser remembers the choice. WCAG 2.1.4 asks for such a switch, because a visitor who controls the browser by voice can type a digit by accident. Its text holds the state: `keys 1 to 4 open the pages: on` or `off`.
- Without the picker there is no switch, so the page keys are then off.
- `base.css` gives the switch no background and a line above it, so that it is readable in the colors of every panel.

## 6. Class names

The names are flat. A modifier uses two hyphens. No name depends on a skin.

| Class | Element | Where | Meaning |
| --- | --- | --- | --- |
| `site` | `div` | shell | The root of everything that a skin styles |
| `skip-link` | `a` | shell | Jumps to `#main` |
| `site-head` | `header` | shell | The navbar |
| `site-title` | `button` | head | The site title, opens the editor |
| `site-logout` | `button` | head | Logout |
| `mode-toggle`, `mode-toggle-icon`, `mode-toggle-label` | `button`, `span`, `span` | head | Night mode toggle |
| `site-nav`, `site-nav-list`, `site-nav-item`, `site-nav-link` | `nav`, `ul`, `li`, `a` | head | The four page links |
| `site-foot` | `footer` | shell | The footer |
| `skin-picker-button`, `skin-picker-label`, `skin-picker-current` | `button`, `span`, `span` | footer | Opens the picker panel and names the active skin |
| `skin-picker-step`, `skin-picker-step--previous`, `skin-picker-step--next`, `skin-picker-step--random` | `button` | footer | Goes to another skin with one tap |
| `skin-picker-step-icon` | `span` | footer | The text sign of a step button |
| `skin-picker-panel` | `div` | footer | The popover that holds the list of skins |
| `skin-picker-groups`, `skin-picker-group`, `skin-picker-era` | `div`, `div`, `p` | footer | All groups, the skins of one era, the name of the era |
| `skin-picker-name`, `skin-picker-year` | `span` | footer | The name and the year in a picker link |
| `page-keys-switch` | `button` | footer | Turns the keys 1 to 4 off and on (section 5.5) |
| `skin-picker`, `skin-picker-list`, `skin-picker-item`, `skin-picker-link` | `nav`, `ul`, `li`, `a` | footer | The skin picker |
| `site-busy` | `div` | shell | Route change in progress |
| `page`, `page--about`, `page--posts`, `page--projects`, `page--readings`, `page--not-found`, `page--error` | `main` | page | The page and its kind |
| `page-head` | `header` | page | Holds the title and the summary |
| `page-title` | `h1` | page | The page heading |
| `page-summary` | `p` | page | The summary line of the page |
| `page-status`, `page-status--error`, `page-status-text`, `page-status-detail` | `p`, `span` | page | Loading and error text |
| `page-action` | `p` | 404, error | Holds the link to the home page |
| `about-picture`, `about-picture-img` | `div`, `img` | about | The picture |
| `about-links`, `about-link` | `ul`, `li` | about | The profile links |
| `about-bio` | `div` | about | The bio from Markdown |
| `items` | `ol` | lists | The list of items |
| `item` | `li` | lists | One post, project or reading |
| `item-title` | `h2` | item | The item heading |
| `item-link` | `a` | item | The main link of the item, in the heading |
| `item-lede` | `p` | project | The one-line description |
| `item-text` | `p` on posts, `div` on projects, `blockquote` on readings | item | The main text: snippet, summary or quote |
| `item-quote` | `blockquote` | reading | Marks the main text as a quote |
| `item-subhead` | `p` | item text | A heading inside the text (section 3.6) |
| `item-meta` | `p` | item | Author, publication and date |
| `item-author`, `item-sep`, `item-publication` | `span` | reading | Author, separator, publication |
| `item-date` | `time` | item | Publish date |
| `item-found` | `p` | reading | The date the owner found the reading |
| `item-links` | `p` | project | Further links of the item |
| `link` | `a` | page | A content link that is not an item title, not in the bio and not in an item text |
| `ornament`, `ornament--<slot>` | `span` | all | A decorative slot (section 8) |
| `visually-hidden` | any | all | Hidden from view, read by screen readers |

## 7. Data hooks

### 7.1 Attributes

| Attribute | On | Value |
| --- | --- | --- |
| `data-skin` | `html` | The id of the active skin |
| `data-mode` | `html` | `light` or `dark` |
| `data-look` | `html` | `default` or `alternate`: whether the visitor changed the look with the toggle (section 5.2) |
| `data-modes` | `html` | `1` or `2`: the number of modes that the active skin declares |
| `data-page` | `.site`, `main`, each `.site-nav-link` | `about`, `posts`, `projects`, `readings`, `not-found`, `error`. On a nav link, the page that the link opens |
| `data-state` | `main` | `loading`, `error`, `ready` |
| `data-status` | `main` of the error page | The HTTP status code |
| `data-title` | `.site`, `.site-title`, the four shell ornaments | The site title text, for `content: attr(data-title)` |
| `data-build-date` | `.site` | The day of the build as `YYYY-MM-DD` (section 7.5) |
| `data-count` | `ol.items`, `ul.about-links`, `ul.site-nav-list`, `ul.skin-picker-list` | The number of children, as a decimal number |
| `data-latest` | `ol.items` | The newest item date of the list, in the visible date format. If no item has a date, the attribute is absent |
| `data-year` | `li.item` | The four-digit year of the item date |
| `data-era`, `data-year` | `li.skin-picker-item` | The `era` and the `year` from the `skin.json` of the listed skin |
| `data-era` | `div.skin-picker-group` | The era of the group. Absent on the group of the house skin |
| `data-month` | `li.item` | The month of the item date, `01` to `12` |
| `data-first-of-year` | `li.item` | A flag with no value. The first item of the list has it. An item whose year differs from the year of the item before it has it too |
| `data-length` | `li.item` | `short`, `medium` or `long`, from the length of the main text |
| `data-kind` | every `a` in `.site` outside `.about-bio` | `nav`, `post`, `app`, `source`, `reading`, `profile`, `text`, `home`, `skin`. `text` is a link inside an item text |
| `data-host` | every external `a` outside `.about-bio` | The host name of the URL in lower case, without a leading `www.` |
| `data-target` | `.mode-toggle` | The mode that a click switches to |
| `data-skin-id` | `.skin-picker-link` | The id of the skin that the link selects |
| `aria-current` | the current nav link, the active picker link | `page` on a nav link, `true` on a picker link |
| `aria-busy` | `main` | `true` in the loading state |

The item date is `originalPublishDate` for a post and a project, and `publishDate` for a reading. The main text is the snippet of a post, the summary of a project and the quote of a reading. `data-length` is `short` under 140 characters, `medium` from 140 to 419, and `long` from 420.

### 7.2 Custom properties

| Property | On | Value |
| --- | --- | --- |
| `--n` | every element that has `data-count` | The same number as `data-count`, as an integer |
| `--i` | each child `li` of those lists | The index of the child, from 0 |
| `--picture` | `.about-picture` | The picture URL as `url('…')` |
| `--build-date`, `--build-volume`, `--build-number` | `.site` | The edition of section 7.5, each as a CSS string |

`--i` and `--n` are plain integers, so `calc()` accepts them, for example `animation-delay: calc(var(--i) * 40ms)` or `hsl(calc(var(--i) / var(--n) * 360) 60% 50%)`. For a visible number, use a CSS counter. `counter-reset: x var(--n)` also works.

These six names are reserved. A custom property that a skin defines starts with `--s-`.

Two properties go the other way. A skin sets `--s-head-height` and `--s-foot-height` on `html`, and `base.css` reads them (section 2.1).

### 7.3 Dates

- Every date is a `time` element with a machine value and visible text.
- The machine value is `datetime="YYYY-MM-DD"`.
- The visible text is the day without a leading zero, the full English month name and the four-digit year, for example `4 March 2021`. This is the format of the site today.
- All parts are read in UTC, so the server and every visitor see the same day.
- A skin that wants the ISO form can print `attr(datetime)` in a pseudo-element of the `time`. A skin that wants only the year can print `attr(data-year)` on the item.

### 7.4 Hooks that are not in the contract, and why

- No `data-first-letter`. `::first-letter` already gives a drop cap.
- No `data-index` for numbers. CSS counters number items and nav links.
- No visitor count, no "last visit", no date of today. The pages do not have this data. The day of the build is in section 7.5.

### 7.5 The edition

The build writes its own day into the shell, so that a skin can show an edition line in the head of every page.

- `data-build-date` on `.site` holds the day, for example `2027-01-01`. It is the UTC day on which `next build` or `next dev` started.
- `--build-date` holds the same day as text with the weekday: `"Friday, 1 January 2027"`. The format after the comma is the one of section 7.3.
- `--build-volume` holds the year minus 2000 in Roman numerals: `"XXVII"`. `--build-number` holds the day of the year, from `"1"` to `"366"`.
- The three properties are strings, and every element in `.site` inherits them. A skin prints them with `content: "Vol. " var(--build-volume) / ""`. They cannot be used in `calc()`.
- The values change only with a new build. They are not the date of the visit, and a skin does not call them "today".
- If the date is missing, the attribute and the three properties are all absent. A skin that prints them puts `.site[data-build-date]` in the selector.
- The variable `NEXT_PUBLIC_BUILD_DATE` sets another day for one build. `npm run test:skins` builds with `2026-01-01`, so that the screenshots do not change from day to day.

## 8. Ornaments

An ornament is `<span class="ornament ornament--<slot>" aria-hidden="true"></span>`. It is empty, it takes no focus and a screen reader skips it. `base.css` sets `display: none` on every ornament. A skin turns on the ones that it uses.

The set is fixed. There are ten slots.

| Slot class | Where | How many |
| --- | --- | --- |
| `ornament--site-top` | In `.site`, after the skip link, before the head | 1 per document |
| `ornament--head` | Last child of `.site-head` | 1 per document |
| `ornament--foot` | First child of `.site-foot` | 1 per document |
| `ornament--site-bottom` | Last child of `.site` | 1 per document |
| `ornament--page-top` | First child of `main` | 1 per page |
| `ornament--page-bottom` | Last child of `main` | 1 per page |
| `ornament--item-top` | First child of each `li.item` | 1 per item |
| `ornament--item-bottom` | Last child of each `li.item` | 1 per item |
| `ornament--status` | Last child of `.page-status` | 1, only in the loading and error states |
| `ornament--busy` | In `.site-busy` | 1, only during a route change |

- The four shell ornaments carry `data-title`.
- Each ornament gives three surfaces: the element, `::before` and `::after`. Every other contract element also has its own `::before` and `::after`.
- A skin can take an ornament out of the flow (`position: fixed` or `absolute`) for an overlay such as scan lines. Such an overlay has `pointer-events: none`.
- Text that a skin writes with `content` is decoration. It is a short fixed string, or it repeats text that the markup holds. Such text comes from `attr(data-title)`, `attr(datetime)`, `attr(data-year)`, `attr(data-host)`, `attr(data-latest)`, the three `--build-` properties or a counter. A skin gives decorative text an empty alternative where the browser supports it: `content: "***" / ""`.
- A skin never puts information that a visitor needs only in generated text.

## 9. The base stylesheet

`skins/base.css` loads on every page, before the skin stylesheet, for every skin. It is small and it has no look. Every rule in it except the last two is wrapped in `:where()`, so its specificity is zero and any skin rule wins.

It contains only this:

1. Resets, all scoped to `.site`:
   - `box-sizing: border-box` on every element and pseudo-element in `.site`.
   - `margin: 0` on `body`.
   - `font: inherit`, `color: inherit` and `letter-spacing: inherit` on `button` in `.site`.
   - `max-width: 100%` and `height: auto` on `img` in `.site`.
   - `[hidden] { display: none }` in `.site`.
2. `.visually-hidden`: `position: absolute`, `width: 1px`, `height: 1px`, `padding: 0`, `margin: -1px`, `overflow: hidden`, `clip-path: inset(50%)`, `white-space: nowrap`, `border: 0`.
3. `.skip-link`: the same declarations as `.visually-hidden`. `.skip-link:focus` undoes them and puts the link at the top left of the screen. It sets `position: fixed`, `width: auto`, `height: auto`, `clip-path: none`, a padding and a high `z-index`.
4. `.ornament { display: none }`.
5. The blocks in an item text (section 3.6): no margin above the first and below the last, and code that wraps (`white-space: pre-wrap` and `text-align: start` on `pre`, `overflow-wrap: anywhere` and `hyphens: manual` on `pre` and `code`).
6. The two bars: `position: sticky`, `z-index: 5` and `backdrop-filter: blur(1rem)` on `.site-head` (with `top: 0`) and on `.site-foot:has(.skin-picker-button)` (with `bottom: 0`).
7. `scroll-padding-top: var(--s-head-height, 6rem)` and `scroll-padding-bottom: var(--s-foot-height, 3.5rem)` on `html`. The controls in the bars get the opposite `scroll-margin`, so that the page does not jump when one of them takes the focus.
8. The place and the size limits of `.skin-picker-panel`. The panel is anchored to the top of the footer bar (`anchor-name: --site-foot`). A browser without popovers shows the panel all the time, so there it stays in the flow of the footer and is low. The switch for the page keys, at the end of the panel: a full row without a background, with a line above it.
9. The one-row layout of the picker: `display: flex` on `.skin-picker` and on its button, the ellipsis on `.skin-picker-current`, and a size of 1.75rem by 1.75rem or more on a step button.
10. `.skin-picker-panel:not(:popover-open) { display: none !important }`. This rule wins over a skin, so that a skin that sets `display` does not show the closed panel.
11. `html[data-modes="1"] .mode-toggle { display: none !important }`. This rule wins over a skin, because a skin with one mode has no working toggle.

Apart from the bars and the panel, it does not set fonts, colors, list styles, link styles, heading sizes or layout. With `base.css` and no skin, the pages look like plain browser HTML. That is correct.

The reduced-motion rule that the app has today (it shortens every animation and transition under `prefers-reduced-motion: reduce`) stays a global style of the app. It is not in `base.css`. It is a safety net, and section 11 still binds each skin.

## 10. Skin files and scoping

A skin is the folder `skins/<id>/` with three things: `skin.json`, `skin.css` and `assets/`.

### 10.1 Scoping rules for `skin.css`

- Every selector starts with `html[data-skin="<id>"]`. In a selector list, every part starts with it.
- A mode rule adds the mode to the same compound: `html[data-skin="<id>"][data-mode="dark"] .site-head { … }`. A skin with one mode does not need `data-mode` at all.
- After the prefix, a selector names `.site` or a descendant of `.site`. Two exceptions exist: the bare prefix (`html[data-skin="<id>"]`) and the prefix with `body`.
- On `html` and `body`, a skin sets only non-inherited page properties: `background` and its longhands, `color-scheme`, `scrollbar-color`, `scrollbar-width`, `overflow`, `min-height`, and its own `--s-` custom properties. Everything that inherits (font, color, text alignment, cursor, line height) goes on `.site`. The reason is the edit modal rule below.
- A skin generates no box on the page: no `::before` and no `::after` on `html` or `body`. Use the ornaments, or the pseudo-elements of `.site` and of the elements in it.
- A `z-index` is `auto`, a global keyword such as `inherit`, or a plain integer of 19 or less. `var()` and `calc()` are not allowed in it. The limit also applies in `@keyframes`. A rule is exempt when every selector in it names `.skip-link`. The layer of the edit modal and the login modal has `z-index` 20, so a skin cannot cover them.
- The edit modal, the login modal and the history panel render outside `.site`, in a portal that is a sibling of the site root. The `/login` page has no `.site`. They keep the look of the editor in every skin. A skin never selects them.
- A skin never uses these selectors: `*`, `body *`, `body > …`, `div`, `[role="dialog"]`, `[class*=…]`. It uses no `id` other than `#main`. It uses no Grommet or styled-components class name.
- Allowed at-rules: `@media`, `@supports`, `@container`, `@font-face`, `@keyframes`, `@layer`, `@property`. Not allowed: `@import`, `@namespace`.
- The names of `@keyframes`, `@font-face` families, `@layer` and `@property` start with the skin id: `terminal-blink`, `"terminal-mono"`, `--s-…`.
- Every `url()` points into the skin's own `assets/` folder with a relative path. No URL points to another host. The Content Security Policy allows fonts and scripts from the site only.
- A skin uses only hooks from this file. A later contract version can add an element at the end of a shell parent. A skin does not use `:nth-child` or `:last-child` on shell elements in a way that such an addition breaks.
- No `!important`, except inside a `prefers-reduced-motion` block.

### 10.2 `skin.json`

```json
{
  "contract": 1,
  "id": "terminal",
  "name": "Phosphor terminal",
  "era": "Before the web",
  "year": 1984,
  "modes": ["dark"],
  "status": "draft",
  "fonts": [
    {
      "family": "terminal-mono",
      "file": "assets/mono-regular.woff2",
      "weight": "400",
      "style": "normal",
      "license": "OFL-1.1"
    }
  ],
  "notes": "A text terminal of the early 1980s. One color, one font, numbered menus."
}
```

| Field | Type | Rule |
| --- | --- | --- |
| `contract` | integer | The contract version that the skin was written for. Now `1` |
| `id` | string | Matches `^[a-z][a-z0-9-]{1,31}$`. Equal to the folder name and to the `data-skin` value |
| `name` | string | The display name in the picker, 40 characters or fewer. It names a genre, not a product or a brand |
| `era` | string | The era name from the catalog, for example `Homepage era` |
| `year` | integer | One representative year of the style, for sorting |
| `modes` | array | `["light"]`, `["dark"]` or `["light", "dark"]`. If the visitor has no stored choice and no system setting, the first entry is the mode of the skin |
| `status` | string | `draft` or `frozen`. A frozen skin changes only to fix a defect that a contract change caused |
| `fonts` | array | One entry per font file in `assets/`, with `family`, `file`, `weight`, `style` and `license`. If the skin uses system fonts only, the array is empty |
| `notes` | string | The liner notes: plain text, 400 characters or fewer, no HTML |

All nine fields are required. One more field is optional:

| Field | Type | Rule |
| --- | --- | --- |
| `looks` | array | Two names of 20 characters or fewer, for the default and the alternate look, for example `["green", "amber"]`. Only in a skin with two modes (section 5.2) |

No other field is allowed in version 1.

## 11. Accessibility rules for every skin

1. Headings. Each page has one `h1` (`.page-title`), and each item title is an `h2`. The markup gives this order. A skin never hides a heading with `display: none` or `visibility: hidden`. To hide the `h1` from view, a skin uses the declarations of `.visually-hidden` from section 9.
2. Focus. Every link and button shows a visible focus indicator on `:focus-visible`. The indicator is an outline or an equal sign, at least 2 CSS px thick. Its contrast against the colors next to it is at least 3 to 1. A skin never sets `outline: none` without a replacement.
3. Order. The visual order of the controls follows the DOM order closely enough that the tab order makes sense. A skin can reorder with `order` or grid placement inside one parent. The title stays before the nav.
4. Contrast. Body text and link text have a contrast of at least 4.5 to 1 against their background, in every declared mode. Large text (24 px, or 19 px bold) and the parts of a control have at least 3 to 1. Decoration on ornaments is free.
5. Links. A link in text differs from the text by more than color. As the other option, its contrast against the text is at least 3 to 1, and it gets a second sign on hover and focus.
6. Motion. Every animation and transition sits inside `@media (prefers-reduced-motion: no-preference)`. With `reduce`, nothing moves, scrolls or blinks. Nothing flashes more than three times per second in any case. A marquee or a blink runs only on an ornament or on text that also stays readable in a still state.
7. Zoom and reflow. At 200 percent text zoom, no content is cut off or covered. The same applies at a width of 320 CSS px. No page needs horizontal scrolling. Sizes of text use `rem` or `em`. Fixed and sticky elements together cover no more than a third of the height of a 390 by 844 screen. The target is a quarter. Section 2.1 says what stays on screen.
8. Targets. Every link and button in the shell has a hit area of at least 24 by 24 CSS px.
9. Semantics. A skin does not change what an element is. If the screenshot and axe tests pass with it, `display: contents` on a list or a heading is allowed. If they fail, it is not. `display: table` and its family on list elements are not allowed.
10. Text. A skin does not change the case of text in a way that harms meaning, and it does not replace content text with an image.
11. Skip link. In every skin, a skip link that has focus is visible.

## 12. Versioning

- The contract has one integer version. This file is version 1.
- A change is additive only. Each additive change adds 1 to the version. The additive changes are:
  - a new class on an existing element
  - a new attribute or a new allowed value
  - a new custom property
  - a new ornament slot
  - a new optional element at the end of its parent
- A change never renames, removes or moves an element, a class, an attribute or a property. It never changes the meaning or the format of a value. The visible date format is part of this rule.
- A new element is hidden by default (as an ornament is) or it is one that every frozen skin shows correctly with no edit. The proof is that the screenshots of all frozen skins do not change.
- Each change gets one entry in the changelog (section 14) in the same pull request as the markup change. The entry holds the new version, the date, what was added and the reason (which skin needed it). It also holds the check that the frozen skins did not change.
- A skin written for version N works on every later version. `contract` in `skin.json` records N and does not need an update.
- If a change that breaks the rules above is ever needed, it is a new major contract with its own plan. It is out of scope here.

## 13. Stress check

Four skins were checked on paper against this contract. Each entry says how the genre moves are reached with CSS only, and what is out of reach.

### 13.1 Phosphor terminal

- One self-hosted monospace font on `.site`, one color on black. Both modes are dark: one is green and one is amber. `data-look` tells them apart (section 5.2), so green is the first color that every visitor sees, and amber stays when the system setting changes.
- An entry count in the footer: a counter that starts on `.site` and that each `.item` increments. The footer comes after `main`, so it holds the total.
- Numbered menu keys: a counter on `.site-nav-item`, printed as `[1]` before each link. Items get line numbers the same way, or zero-padded with `counter(x, decimal-leading-zero)`.
- Block cursor: `.site-title::after` or `ornament--head` as a solid block with a stepped blink, still under reduced motion. Prompts such as `> ` come from `::before` on `.page-title` and `.item-title`.
- Scan lines and screen curve: `ornament--site-top` as a fixed overlay with a repeating gradient and `pointer-events: none`.
- Dates in ISO form: `attr(datetime)` in a pseudo-element of `time`. Year separators: `li[data-first-of-year]::before` with `attr(data-year)`.
- The numbers of the menu keys are true: the keys 1 to 4 open the pages (section 5.5).
- A page title that types itself out once: a stepped `clip-path` of whole `ch` units works for any short title in a font with one width.
- Not reachable: text that types itself one character at a time for long text that wraps. A command line that accepts input. A real character grid for the Markdown bio (long words and images break it).

### 13.2 Free-host homepage, 1997

- Tiled background: a small image from `assets/` on `body`. Centered text, system serif fonts, default-blue links and beveled borders on `.site`.
- Marquee: `ornament--site-top` or `ornament--head` with `content: attr(data-title)` and a translate animation, still under reduced motion.
- Blinking text: a stepped opacity animation on an ornament's text (for example a fixed "NEW!" on `li[data-first-of-year]`), slower than three flashes per second.
- Under-construction signs, divider bars and "best viewed with" plates: images drawn by the skin author on the six shell and page ornaments and on the item ornaments. They show no real brand.
- "Last updated" line: `ol.items::before` with `attr(data-latest)`. This is real data.
- Visitor counter look: a row of digit tiles on `ornament--foot`. On a list page a counter reset from `--n` shows the item count as digits.
- Not reachable: a count of visitors, because the pages have no such data. The footer counter shows fixed digits and is decoration. Also not reachable: a guestbook, a web ring with working links, cursor trails and background sound. A frameset that keeps the nav in a second document is out of reach too.

### 13.3 Newspaper broadsheet

- Masthead: `.site-title` set large in a display face, centered, with double rules. A second small copy of the title (a running head) comes from `attr(data-title)` on `ornament--site-top`.
- Multi-column text: `columns` on `ol.items` or on `.about-bio`, with `break-inside: avoid` on items and `column-rule` for the rules. `.page-head` uses `column-span: all`.
- Datelines: `time.item-date` in small caps before the text (the item is a grid, so the date moves above the text). `attr(data-host)` or `.item-publication` gives the source line. `.item-author` gives a byline on readings.
- Lead story: `li[data-length="long"]` or `li:first-child` gets `column-span: all` and a larger headline. Drop caps come from `::first-letter`.
- Edition line: `attr(data-latest)` on `ol.items::before`.
- Edition line in the masthead: the day of the build with a volume and a number (section 7.5).
- Not reachable: a byline on posts and projects (no author data). Photos and captions per story (no image data). A story that continues on another page.

### 13.4 Bento grid, 2024

- Cells: `ol.items` is a grid with `repeat(auto-fill, minmax(…))`. Each `li.item` is a rounded cell.
- Mixed sizes: `data-length` sets the span (`long` spans two columns, `short` one). `:nth-child` patterns and `data-kind` add variety. Colors rotate with `--i` and `--n`.
- One cell per fact on the about page: `main.page--about` is the grid. `.page-head`, `.about-picture`, each `li.about-link` (through `display: contents` or `subgrid` on `ul.about-links`) and `.about-bio` are cells.
- Reflow on a phone: `auto-fill` and media or container queries bring the grid to one column. `grid-auto-flow: dense` fills gaps.
- Not reachable: a cell size that the owner chooses per item (no "featured" field). An icon or a picture per item (no image data, and brand logos are out). Splitting one item into several cells of the page grid while the item also keeps its own box. Splitting the bio into one cell per paragraph with reliable sizes. Live cells (a clock, a status, a map).

### 13.5 Hooks added because of this check

The check found gaps that a small additive hook closes. These hooks are already in the sections above.

| Hook | Closes |
| --- | --- |
| `data-first-of-year` on `li.item` | Year headings and "NEW!" marks (terminal, homepage, newspaper). CSS cannot compare an item with the one before it |
| `data-length` on `li.item` | Mixed cell sizes and a lead story (bento, newspaper) |
| `data-latest` on `ol.items` | A real "last updated" or edition line (homepage, newspaper) |
| `data-host` on external links | A source line or a host label from real data (newspaper, terminal) |
| `data-title` on the four shell ornaments | A marquee and a running head. `attr()` reads only the element's own attributes |
| `data-page` on `.site` | A head or footer that differs per page, without `:has()` |
| `--picture` on `.about-picture` | The picture as a background with blend modes (the house skin needs it) |

### 13.6 Gaps that stay open

If a design session meets one of them, it goes to the ceiling log.

1. Behavior: key shortcuts other than the page keys (section 5.5), typed input, a menu that opens, tabs, windows.
2. Data that the pages do not have: visitor counts, today's date (only the day of the build), authors of posts, pictures per item, a "featured" flag.
3. Moving an element to another branch of the tree, for example the newest posts in a sidebar on the about page.
4. Per-character effects on text that wraps.
5. The phone nav is four links in a row or a wrap. A drop-down menu, as the site has today on a phone, is not in the contract.

## 14. Changelog

| Version | Date | Change | Reason | Frozen skins checked |
| --- | --- | --- | --- | --- |
| 1 | 2026-12-31 | First version | Phase 0, step P0-1 | None exist |
| 1 | 2026-12-31 | Added `data-modes` on `html`, and a rule in `base.css` that hides the mode toggle while it is `1` | A skin with one mode showed a toggle that did nothing until the app started | `house`: no change |
| 1 | 2026-12-31 | Section 10.1 now states two rules that `scripts/check-skin-scope.js` enforces: no `::before` or `::after` on `html` or `body`, and a `z-index` of at most 19 outside the skip link | A skin could cover the edit modal and the login modal | `house`: no change |
| 1 | 2026-12-31 | Section 2.1: the head and the footer stay on screen in every skin. `base.css` makes both sticky, sets the scroll padding from `--s-head-height` and `--s-foot-height`, and leaves the footer in the flow while the picker is off | The owner asked for it: on a long page, a visitor had to scroll to the end to reach the footer | `house`: changed on purpose, new references |
| 1 | 2026-12-31 | Section 2.2: the picker has a button and a panel. Added `skin-picker-button`, `skin-picker-label`, `skin-picker-current`, `skin-picker-panel`, and `data-era` and `data-year` on `li.skin-picker-item`. `ul.skin-picker-list` keeps its class and attributes, and moved from the `nav` into the panel | The owner asked for a list that stays hidden until a visitor asks for it, and that can hold up to 99 skins | `house`: changed on purpose, new references |
| 1 | 2026-12-31 | Section 2.2: the panel groups the skins by era, and the footer has three step buttons. Added `skin-picker-groups`, `skin-picker-group`, `skin-picker-era`, `skin-picker-name`, `skin-picker-year`, `skin-picker-step` with its three modifiers, and `skin-picker-step-icon`. There is now one `ul.skin-picker-list` per group | The owner chose this design for the open list, and wants to flip through the skins with one tap | `house`: changed on purpose, new references |
| 1 | 2027-01-01 | Section 7.5: added `data-build-date`, `--build-date`, `--build-volume` and `--build-number` on `.site` | The `broadsheet` skin needed an edition line under its nameplate, and no date of the paper itself was on the page | `house`: no change |
| 1 | 2027-01-01 | Section 3.6: the summary of a project and the quote of a reading render as blocks. `.item-text` on a project is now a `div` that holds `p` elements (it was a `p`, which cannot hold a block). Inside `.item-text` there can be more than one `p`, and `br`, `a`, `code`, `pre`, `strong` and `em`. Added `item-subhead` and the value `text` of `data-kind`. `base.css` wraps code and drops the outer margins of the blocks | The stored texts hold HTML from an older version of the site, and every skin printed the tags | `house`: projects and readings changed on purpose, new references. About, posts and 404: no change |
| 1 | 2027-01-01 | Section 5.5: the keys 1 to 4 open the four pages. Added `button.page-keys-switch` at the end of `.skin-picker-panel`, which turns the keys off, and its rule in `base.css` | The menu of the `terminal` skin has numbers, and they did nothing | `house`: no change |
| 1 | 2027-01-01 | Section 5.2: added `data-look` on `html` and the optional field `looks` in `skin.json`, which names the two looks for the toggle | The `terminal` skin showed amber while the mode differed from the system setting, so a visitor who chose amber saw green after the system changed between light and dark. A screen reader heard "switch to dark mode" for a change from green to amber | `house` and `broadsheet`: no change |

These entries keep version 1, because version 1 was not yet on the live site.
