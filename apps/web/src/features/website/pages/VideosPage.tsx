import { Box, Container, Typography, Card, CardContent, Grid2 as Grid } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { PageHeader, PageLoader } from '@/components/CmsContent';
import { fetchVideos, getLocalized } from '@/services/public';
import { appConfig } from '@/config/app';

export function VideosPage() {
  const { i18n } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['public-videos'], queryFn: fetchVideos });

  return (
    <>
      <Seo title="Videos" canonical={`${appConfig.publicSiteUrl}/videos`} />
      <PageHeader title="Videos" subtitle="Watch our work in action" />
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        {isLoading ? <PageLoader /> : (
          <Grid container spacing={3}>
            {data?.map((video) => (
              <Grid key={video.id} size={{ xs: 12, md: 6 }}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>{getLocalized(video.title, i18n.language)}</Typography>
                    <Box
                      component="iframe"
                      src={`https://www.youtube.com/embed/${video.youtubeId}`}
                      title={getLocalized(video.title, i18n.language)}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      loading="lazy"
                      sx={{ width: '100%', aspectRatio: '16/9', border: 0, borderRadius: 1 }}
                    />
                    {video.description && (
                      <Typography color="text.secondary" sx={{ mt: 1 }}>{getLocalized(video.description, i18n.language)}</Typography>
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
