import { SeoHead } from '../components/SeoHead';
import { HomeLink, Page } from '../components/site/Page';
import { SitePage } from '../components/site/types';

type ErrorProps = {
  statusCode: number;
};

const ErrorPage: SitePage<ErrorProps> = ({ statusCode }) => (
  <>
    <SeoHead
      title="dslama.net - page error"
      description="Page error"
      path="/"
      noIndex
    />
    <Page
      name="error"
      title={`Error ${statusCode}`}
      summary="There was an error while processing this page request."
      status={statusCode}>
      <HomeLink />
    </Page>
  </>
);

ErrorPage.pageName = 'error';

ErrorPage.getInitialProps = ({ res, err }) => ({
  statusCode: res
    ? res.statusCode
    : err && err.statusCode
      ? err.statusCode
      : 404,
});

export default ErrorPage;
