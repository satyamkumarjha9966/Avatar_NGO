import { Container, Alert } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { CmsContent, PageHeader, PageLoader } from '@/components/CmsContent';
import { fetchPublicPage, getLocalized } from '@/services/public';
import { appConfig } from '@/config/app';

interface CmsPageViewProps {
  slug: string;
  path: string;
  fallbackTitle?: string;
}

export function CmsPageView({ slug, path, fallbackTitle }: CmsPageViewProps) {
  const { i18n } = useTranslation();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-page', slug],
    queryFn: () => fetchPublicPage(slug),
  });

  if (isLoading) return <PageLoader />;
  if (isError || !data) {
    return (
      <Container sx={{ py: 8 }}>
        <Alert severity="info">Page content is being prepared.</Alert>
      </Container>
    );
  }

  const title = getLocalized(data.title, i18n.language) || fallbackTitle || slug;

  return (
    <>
      <Seo
        title={title}
        description={data.excerpt ? getLocalized(data.excerpt, i18n.language) : undefined}
        canonical={`${appConfig.publicSiteUrl}${path}`}
      />
      <PageHeader title={title} subtitle={data.excerpt ? getLocalized(data.excerpt, i18n.language) : undefined} />
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        <CmsContent content={data.content} lang={i18n.language} />
      </Container>
    </>
  );
}
