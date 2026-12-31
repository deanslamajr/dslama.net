import { AppProps } from 'next/app';
import Head from 'next/head';
import Router from 'next/router';
import React from 'react';
import { ApolloProvider, NormalizedCacheObject } from '@apollo/client';
import { createGlobalStyle } from 'styled-components';

import { useApollo } from '../graphql/useApollo';
import { Provider as EditModeProvider } from '../contexts/EditModeState';
import { SkinProvider } from '../contexts/Skin';
import { ThemeModeProvider } from '../contexts/ThemeMode';
import { EditorRoot } from '../components/EditorRoot';
import { SiteShell } from '../components/site/SiteShell';
import { SitePage } from '../components/site/types';

import '../../skins/base.css';

const ReducedMotion = createGlobalStyle`
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
`;

// Pages without getStaticProps (login, 404) have no Apollo state.
type PageProps = { initialApolloState?: NormalizedCacheObject | null };

const MyApp: React.FC<AppProps<PageProps>> = ({ Component, pageProps }) => {
  const apolloClient = useApollo(pageProps.initialApolloState);
  const [isChangingRoute, setIsChangingRoute] = React.useState(false);
  const { pageName } = Component as SitePage;

  React.useEffect(() => {
    Router.events.on('routeChangeStart', () => setIsChangingRoute(true));
    Router.events.on('routeChangeComplete', () => setIsChangingRoute(false));
    Router.events.on('routeChangeError', () => setIsChangingRoute(false));
    setIsChangingRoute(false);
  }, []);

  return (
    <SkinProvider>
      <Head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" type="image/png" sizes="64x64" href="/favicon.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link
          rel="alternate"
          type="application/atom+xml"
          title="dslama.net posts"
          href="/api/feeds/posts"
        />
        <link
          rel="alternate"
          type="application/atom+xml"
          title="dslama.net readings"
          href="/api/feeds/readings"
        />
      </Head>
      <ThemeModeProvider>
        <ReducedMotion />
        <ApolloProvider client={apolloClient}>
          <EditModeProvider>
            {pageName ? (
              <SiteShell pageName={pageName} isChangingRoute={isChangingRoute}>
                <Component {...pageProps} />
              </SiteShell>
            ) : (
              <EditorRoot full>
                <Component {...pageProps} />
              </EditorRoot>
            )}
          </EditModeProvider>
        </ApolloProvider>
      </ThemeModeProvider>
    </SkinProvider>
  );
};

export default MyApp;
