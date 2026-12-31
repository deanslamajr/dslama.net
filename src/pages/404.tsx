import { SeoHead } from '../components/SeoHead';
import { HomeLink, Page } from '../components/site/Page';
import { SitePage } from '../components/site/types';

const NotFound: SitePage = () => (
  <>
    <SeoHead
      title="dslama.net - page not found"
      description="Page not found"
      path="/404"
      noIndex
    />
    <Page name="not-found" title="Page not found">
      <HomeLink />
    </Page>
  </>
);

NotFound.pageName = 'not-found';

export default NotFound;
