import Document, {
  DocumentContext,
  Head,
  Html,
  Main,
  NextScript,
} from 'next/document';
import { ServerStyleSheet } from 'styled-components';

import manifest from '../generated/skins.json';

const { baseStylesheet, defaultSkin, skins } = manifest;
const { modes, stylesheet: defaultStylesheet } = skins.find(
  skin => skin.id === defaultSkin
) as (typeof skins)[number];

export default class MyDocument extends Document {
  static async getInitialProps(ctx: DocumentContext) {
    const sheet = new ServerStyleSheet();
    const originalRenderPage = ctx.renderPage;

    try {
      ctx.renderPage = () =>
        originalRenderPage({
          enhanceApp: App => props => sheet.collectStyles(<App {...props} />),
        });

      const initialProps = await Document.getInitialProps(ctx);
      return {
        ...initialProps,
        styles: (
          <>
            {initialProps.styles}
            {sheet.getStyleElement()}
          </>
        ),
      };
    } finally {
      sheet.seal();
    }
  }

  render(): React.JSX.Element {
    return (
      <Html
        lang="en"
        data-skin={defaultSkin}
        data-mode="light"
        data-modes={modes.length}>
        <Head>
          {baseStylesheet && <link rel="stylesheet" href={baseStylesheet} />}
          {/* It blocks on purpose: it sets the skin before the first paint. */}
          <script src="/skin-boot.js" />
          <noscript>
            <link rel="stylesheet" href={defaultStylesheet} />
          </noscript>
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
