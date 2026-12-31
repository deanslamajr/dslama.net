import { appTitle } from '../constants';
import { EditorPortal } from '../components/EditorRoot';
import { PostsPageEditModal } from '../components/editModals/posts';
import { SeoHead } from '../components/SeoHead';
import { DateMeta, ItemList, ItemTitle } from '../components/site/ItemList';
import { Page } from '../components/site/Page';
import { SitePage } from '../components/site/types';
import { useState as useEditModeState } from '../contexts/EditModeState';
import getStaticPropsFactory from '../graphql/getStaticPropsFactory';
import {
  useFetchPostsQuery,
  FetchPostsDocument,
} from '../graphql/generated/ops';

const Posts: SitePage = () => {
  const { data, error } = useFetchPostsQuery();
  const [editModeState] = useEditModeState();
  const page = data?.postsPage;

  return (
    <>
      <SeoHead
        title={`${appTitle} - posts`}
        description={page?.summary || ''}
        path="/posts"
      />
      <Page
        name="posts"
        title="posts"
        summary={page?.summary}
        error={error}
        isLoading={!page}>
        {page && (
          <ItemList
            items={page.posts.map(post => ({
              id: post.id,
              date: post.originalPublishDate,
              text: post.snippet,
              body: (
                <>
                  <ItemTitle title={post.title} url={post.url} kind="post" />
                  {post.snippet && <p className="item-text">{post.snippet}</p>}
                  <DateMeta date={post.originalPublishDate} />
                </>
              ),
            }))}
          />
        )}
      </Page>
      {page && !error && editModeState.showModal && (
        <EditorPortal>
          <PostsPageEditModal initialValues={page} />
        </EditorPortal>
      )}
    </>
  );
};

Posts.pageName = 'posts';

export const getStaticProps = getStaticPropsFactory(FetchPostsDocument);

export default Posts;
