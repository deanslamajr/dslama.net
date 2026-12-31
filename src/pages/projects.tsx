import { appTitle } from '../constants';
import { safeUrl } from '../contentPolicy';
import { EditorPortal } from '../components/EditorRoot';
import { ProjectsPageEditModal } from '../components/editModals/projects';
import { SeoHead } from '../components/SeoHead';
import { ExternalLink } from '../components/site/ExternalLink';
import { DateMeta, ItemList, ItemTitle } from '../components/site/ItemList';
import { Page } from '../components/site/Page';
import { SitePage } from '../components/site/types';
import { useState as useEditModeState } from '../contexts/EditModeState';
import getStaticPropsFactory from '../graphql/getStaticPropsFactory';
import {
  useFetchProjectsQuery,
  FetchProjectsDocument,
} from '../graphql/generated/ops';

const SourceLink: React.FC<{ url: string }> = ({ url }) => {
  const href = safeUrl(url);
  return href ? (
    <p className="item-links">
      <ExternalLink className="link" href={href} kind="source">
        source
      </ExternalLink>
    </p>
  ) : null;
};

const Projects: SitePage = () => {
  const { data, error } = useFetchProjectsQuery();
  const [editModeState] = useEditModeState();
  const page = data?.projectsPage;

  return (
    <>
      <SeoHead
        title={`${appTitle} - projects`}
        description={page?.summary || ''}
        path="/projects"
      />
      <Page
        name="projects"
        title="projects"
        summary={page?.summary}
        error={error}
        isLoading={!page}>
        {page && (
          <ItemList
            items={page.projects.map(project => ({
              id: project.id,
              date: project.originalPublishDate,
              text: project.summary,
              body: (
                <>
                  <ItemTitle
                    title={project.name}
                    url={project.appUrl}
                    kind="app"
                  />
                  {project.description && (
                    <p className="item-lede">{project.description}</p>
                  )}
                  {project.summary && (
                    <p className="item-text">{project.summary}</p>
                  )}
                  <DateMeta date={project.originalPublishDate} />
                  <SourceLink url={project.sourceUrl} />
                </>
              ),
            }))}
          />
        )}
      </Page>
      {page && !error && editModeState.showModal && (
        <EditorPortal>
          <ProjectsPageEditModal initialValues={page} />
        </EditorPortal>
      )}
    </>
  );
};

Projects.pageName = 'projects';

export const getStaticProps = getStaticPropsFactory(FetchProjectsDocument);

export default Projects;
