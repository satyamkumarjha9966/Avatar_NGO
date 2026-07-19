import { useParams } from 'react-router-dom';
import { Container, Chip, Box } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { CmsContent, PageHeader, PageLoader } from '@/components/CmsContent';
import { fetchEvent, getLocalized } from '@/services/public';
import { appConfig } from '@/config/app';

export function EventDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { i18n } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: ['event', slug],
    queryFn: () => fetchEvent(slug!),
    enabled: !!slug,
  });

  if (isLoading || !data) return <PageLoader />;
  const title = getLocalized(data.title, i18n.language);

  return (
    <>
      <Seo title={title} description={getLocalized(data.excerpt, i18n.language)} canonical={`${appConfig.publicSiteUrl}/events/${slug}`} type="article" />
      <PageHeader title={title} subtitle={getLocalized(data.excerpt, i18n.language)} />
      <Container maxWidth="md" sx={{ py: 4, pb: 8 }}>
        <Box sx={{ mb: 3, display: 'flex', gap: 1 }}>
          <Chip label={new Date(data.startDate).toLocaleString()} />
          {data.location && <Chip label={data.location} variant="outlined" />}
        </Box>
        <CmsContent content={data.description} lang={i18n.language} />
      </Container>
    </>
  );
}
