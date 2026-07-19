import { Container, Typography, Card, CardContent, Grid2 as Grid, Alert } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { CmsContent, PageHeader, PageLoader } from '@/components/CmsContent';
import { fetchPublicPage, getLocalized } from '@/services/public';

export function AboutPage() {
  const { i18n } = useTranslation();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-page', 'about-us'],
    queryFn: () => fetchPublicPage('about-us'),
  });

  if (isLoading) return <PageLoader />;
  if (isError || !data) {
    return (
      <Container sx={{ py: 8 }}>
        <Alert severity="info">About page content is being prepared.</Alert>
      </Container>
    );
  }

  const title = getLocalized(data.title, i18n.language);

  return (
    <>
      <Seo title={title} description={data.excerpt ? getLocalized(data.excerpt, i18n.language) : undefined} canonical={`${import.meta.env.VITE_PUBLIC_SITE_URL}/about`} />
      <PageHeader title={title} subtitle={data.excerpt ? getLocalized(data.excerpt, i18n.language) : undefined} />
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        <CmsContent content={data.content} lang={i18n.language} />
      </Container>
    </>
  );
}

export function MissionPage() {
  const { i18n } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: ['public-page', 'mission-vision'],
    queryFn: () => fetchPublicPage('mission-vision'),
  });

  if (isLoading) return <PageLoader />;
  if (!data) return null;

  return (
    <>
      <Seo title="Mission & Vision" canonical={`${import.meta.env.VITE_PUBLIC_SITE_URL}/mission`} />
      <PageHeader title={getLocalized(data.title, i18n.language)} />
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        <CmsContent content={data.content} lang={i18n.language} />
      </Container>
    </>
  );
}

export function ContactPage() {
  const { i18n } = useTranslation();
  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: async () => {
      const { fetchPublicSettings } = await import('@/services/public');
      return fetchPublicSettings();
    },
  });

  return (
    <>
      <Seo title="Contact Us" canonical={`${import.meta.env.VITE_PUBLIC_SITE_URL}/contact`} />
      <PageHeader title="Contact Us" subtitle="Get in touch with our team" />
      <Container maxWidth="md" sx={{ py: 4, pb: 8 }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Contact Information</Typography>
                {settings && (
                  <>
                    <Typography><strong>Email:</strong> {settings.email}</Typography>
                    {settings.phone && <Typography><strong>Phone:</strong> {settings.phone}</Typography>}
                    <Typography sx={{ mt: 1 }}>{getLocalized(settings.address, i18n.language)}</Typography>
                    {settings.city && <Typography>{settings.city}, {settings.state} {settings.postalCode}</Typography>}
                  </>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </>
  );
}
