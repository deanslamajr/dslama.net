import { appTitle } from '../constants';
import { LINK_PROTOCOLS, safeUrl } from '../contentPolicy';
import { toPlainText } from '../text';
import { AboutPageEditModal } from '../components/editModals/about';
import { EditorPortal } from '../components/EditorRoot';
import { SeoHead } from '../components/SeoHead';
import { Bio } from '../components/site/Bio';
import { cssVars } from '../components/site/cssVars';
import { ExternalLink } from '../components/site/ExternalLink';
import { Page } from '../components/site/Page';
import { SitePage } from '../components/site/types';
import { useState as useEditModeState } from '../contexts/EditModeState';
import getStaticPropsFactory from '../graphql/getStaticPropsFactory';
import {
  useFetchAboutQuery,
  FetchAboutDocument,
  FetchAboutQuery,
} from '../graphql/generated/ops';

type AboutLink = FetchAboutQuery['aboutPage']['links'][number];

// Percent-encode characters that could end the url('...') token.
const toCssUrl = (value: string) =>
  `url('${value.replace(
    /["'()\\\s]/g,
    c => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`
  )}')`;

const Picture: React.FC<{ url: string }> = ({ url }) => {
  const src = safeUrl(url);
  return src ? (
    <div
      className="about-picture"
      style={cssVars({ '--picture': toCssUrl(src) })}>
      <img
        className="about-picture-img"
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
      />
    </div>
  ) : null;
};

const ProfileLink: React.FC<{ link: AboutLink }> = ({ link }) => {
  const href = safeUrl(link.url, LINK_PROTOCOLS);
  return href ? (
    <ExternalLink className="link" href={href} kind="profile">
      {link.name}
    </ExternalLink>
  ) : (
    <>{link.name}</>
  );
};

const Home: SitePage = () => {
  const { data, error } = useFetchAboutQuery();
  const [editModeState] = useEditModeState();
  const page = data?.aboutPage;

  return (
    <>
      <SeoHead
        title={appTitle}
        description={toPlainText(page?.bio || '')}
        path="/"
      />
      <Page
        name="about"
        title="about"
        summary={page?.title}
        error={error}
        isLoading={!page}>
        {page && (
          <>
            <Picture url={page.pictureURL} />
            {page.links.length > 0 && (
              <ul
                className="about-links"
                data-count={page.links.length}
                style={cssVars({ '--n': page.links.length })}>
                {page.links.map((link, index) => (
                  <li
                    key={link.id}
                    className="about-link"
                    style={cssVars({ '--i': index })}>
                    <ProfileLink link={link} />
                  </li>
                ))}
              </ul>
            )}
            <Bio markdown={page.bio} />
          </>
        )}
      </Page>
      {data && !error && editModeState.showModal && (
        <EditorPortal>
          <AboutPageEditModal initialValues={data} />
        </EditorPortal>
      )}
    </>
  );
};

Home.pageName = 'about';

export const getStaticProps = getStaticPropsFactory(FetchAboutDocument);

export default Home;
