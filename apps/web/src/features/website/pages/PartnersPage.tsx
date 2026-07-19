import { Container, Typography, Card, CardContent, Grid2 as Grid, Chip } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { CmsContent, PageHeader, PageLoader } from '@/components/CmsContent';
import { fetchPartners, fetchPublicPage, getLocalized } from '@/services/public';
import { appConfig } from '@/config/app';

export function PartnersPage() {
  const { i18n } = useTranslation();
  const { data: page } = useQuery({ queryKey: ['public-page', 'partner-with-us'], queryFn: () => fetchPublicPage('partner-with-us') });
  const { data, isLoading } = useQuery({ queryKey: ['public-partners'], queryFn: fetchPartners });

  return (
    <>
      <Seo title="Our Partners" canonical={`${appConfig.publicSiteUrl}/partner-with-us`} />
      <PageHeader title="Partner With Us" subtitle="Organizations that amplify our impact" />
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        {page && <CmsContent content={page.content} lang={i18n.language} />}
        <Typography variant="h5" sx={{ mt: 4, mb: 2 }}>Our Partners</Typography>
        {isLoading ? <PageLoader /> : (
          <Grid container spacing={3}>
            {data?.map((partner) => (
              <Grid key={partner.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Typography variant="h6">{getLocalized(partner.name, i18n.language)}</Typography>
                    <Chip label={partner.partnerType} size="small" sx={{ my: 1 }} />
                    {partner.description && (
                      <Typography color="text.secondary">{getLocalized(partner.description, i18n.language)}</Typography>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Container>
    </>
  );
}
