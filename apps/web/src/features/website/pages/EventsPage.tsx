import { Box, Container, Typography, Card, CardContent, Grid2 as Grid, Chip } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { PageHeader, PageLoader } from '@/components/CmsContent';
import { fetchEvents, getLocalized } from '@/services/public';
import { appConfig } from '@/config/app';

export function EventsPage() {
  const { i18n } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['public-events'], queryFn: fetchEvents });

  return (
    <>
      <Seo title="Events" canonical={`${appConfig.publicSiteUrl}/events`} />
      <PageHeader title="Events" subtitle="Upcoming events and community gatherings" />
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        {isLoading ? <PageLoader /> : (
          <Grid container spacing={3}>
            {data?.map((event) => (
              <Grid key={event.id} size={{ xs: 12, md: 6 }}>
                <Card component={RouterLink} to={`/events/${event.slug}`} sx={{ textDecoration: 'none', height: '100%' }}>
                  <CardContent>
                    <Typography variant="h6">{getLocalized(event.title, i18n.language)}</Typography>
                    <Typography color="text.secondary" sx={{ mt: 1 }}>{getLocalized(event.excerpt, i18n.language)}</Typography>
                    <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Chip label={new Date(event.startDate).toLocaleDateString()} size="small" />
                      {event.location && <Chip label={event.location} size="small" variant="outlined" />}
                    </Box>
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
