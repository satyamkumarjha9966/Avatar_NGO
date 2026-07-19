import { useParams } from 'react-router-dom';
import { Container } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { CmsContent, PageHeader, PageLoader } from '@/components/CmsContent';
import { fetchBlog, fetchNewsPost, fetchSuccessStory, getLocalized } from '@/services/public';
import { appConfig } from '@/config/app';

type ContentType = 'blog' | 'news' | 'story';

const fetchers: Record<ContentType, (slug: string) => Promise<{ title: { en: string; hi?: string }; excerpt?: { en: string; hi?: string }; content: { en: string; hi?: string } }>> = {
  blog: fetchBlog,
  news: fetchNewsPost,
  story: fetchSuccessStory,
};

interface ContentDetailPageProps {
  type: ContentType;
  basePath: string;
}

export function ContentDetailPage({ type, basePath }: ContentDetailPageProps) {
  const { slug } = useParams<{ slug: string }>();
  const { i18n } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: [type, slug],
    queryFn: () => fetchers[type](slug!),
    enabled: !!slug,
  });

  if (isLoading || !data) return <PageLoader />;
  const title = getLocalized(data.title, i18n.language);

  return (
    <>
      <Seo title={title} description={data.excerpt ? getLocalized(data.excerpt, i18n.language) : undefined} canonical={`${appConfig.publicSiteUrl}${basePath}/${slug}`} type="article" />
      <PageHeader title={title} subtitle={data.excerpt ? getLocalized(data.excerpt, i18n.language) : undefined} />
      <Container maxWidth="md" sx={{ py: 4, pb: 8 }}>
        <CmsContent content={data.content} lang={i18n.language} />
      </Container>
    </>
  );
}
