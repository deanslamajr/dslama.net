import { appTitle } from '../constants';
import { safeUrl } from '../contentPolicy';
import { formatDate } from '../utils';
import { EditorPortal } from '../components/EditorRoot';
import { ReadingsPageEditModal } from '../components/editModals/readings';
import { SeoHead } from '../components/SeoHead';
import { DateText, ItemList, ItemTitle } from '../components/site/ItemList';
import { Page } from '../components/site/Page';
import { SitePage } from '../components/site/types';
import { useState as useEditModeState } from '../contexts/EditModeState';
import getStaticPropsFactory from '../graphql/getStaticPropsFactory';
import {
  useFetchReadingsQuery,
  FetchReadingsDocument,
  FetchReadingsQuery,
} from '../graphql/generated/ops';

type Reading = FetchReadingsQuery['readingsPage']['readings'][number];

const ReadingMeta: React.FC<{ reading: Reading }> = ({ reading }) => {
  const { author, publication, publishDate } = reading;
  const hasSource = Boolean(author || publication);
  const hasDate = Boolean(formatDate(publishDate));
  if (!hasSource && !hasDate) return null;

  return (
    <p className="item-meta">
      {author && <span className="item-author">{author}</span>}
      {author && publication && <span className="item-sep"> @ </span>}
      {publication && <span className="item-publication">{publication}</span>}
      {hasSource && hasDate && ' '}
      <DateText className="item-date" date={publishDate} />
    </p>
  );
};

const ReadingBody: React.FC<{ reading: Reading }> = ({ reading }) => (
  <>
    <ItemTitle title={reading.title} url={reading.url} kind="reading" />
    {reading.quote && (
      <blockquote className="item-text item-quote" cite={safeUrl(reading.url)}>
        <p>{reading.quote}</p>
      </blockquote>
    )}
    <ReadingMeta reading={reading} />
    {formatDate(reading.foundDate) && (
      <p className="item-found">
        found <DateText date={reading.foundDate} />
      </p>
    )}
  </>
);

const ReadingsPage: SitePage = () => {
  const { data, error } = useFetchReadingsQuery();
  const [editModeState] = useEditModeState();
  const page = data?.readingsPage;

  return (
    <>
      <SeoHead
        title={`${appTitle} - readings`}
        description={page?.summary || ''}
        path="/readings"
      />
      <Page
        name="readings"
        title="readings"
        summary={page?.summary}
        error={error}
        isLoading={!page}>
        {page && (
          <ItemList
            items={page.readings.map(reading => ({
              id: reading.id,
              date: reading.publishDate,
              text: reading.quote,
              body: <ReadingBody reading={reading} />,
            }))}
          />
        )}
      </Page>
      {page && !error && editModeState.showModal && (
        <EditorPortal>
          <ReadingsPageEditModal initialValues={page} />
        </EditorPortal>
      )}
    </>
  );
};

ReadingsPage.pageName = 'readings';

export const getStaticProps = getStaticPropsFactory(FetchReadingsDocument);

export default ReadingsPage;
