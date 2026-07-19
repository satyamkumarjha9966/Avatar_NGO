import { useParams } from 'react-router-dom';
import { Box, Typography, Container, Card, CardContent, Grid2 as Grid, Chip } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { PageLoader } from '@/components/CmsContent';
import { fetchPublicProgramBySlug } from '@/services/programs';
import { getLocalized } from '@/services/public';
import { appConfig } from '@/config/app';

export function ProgramDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { i18n } = useTranslation();

  const { data: program, isLoading } = useQuery({
    queryKey: ['program', slug],
    queryFn: () => fetchPublicProgramBySlug(slug!),
    enabled: !!slug,
  });

  if (isLoading || !program) return <PageLoader />;

  const title = getLocalized(program.name, i18n.language);

  return (
    <>
      <Seo title={title} description={getLocalized(program.summary, i18n.language)} canonical={`${appConfig.publicSiteUrl}/programs/${slug}`} />
      <Box sx={{ bgcolor: 'primary.main', color: 'white', py: 6 }}>
        <Container maxWidth="lg">
          <Typography variant="h3" component="h1" gutterBottom>{title}</Typography>
          <Typography variant="h6" sx={{ opacity: 0.9 }}>{getLocalized(program.summary, i18n.language)}</Typography>
        </Container>
      </Box>
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        <Box dangerouslySetInnerHTML={{ __html: getLocalized(program.description, i18n.language) }} sx={{ mb: 4 }} />

        {program.impactMetrics.length > 0 && (
          <Box sx={{ mb: 4 }}>
            <Typography variant="h5" gutterBottom>Impact</Typography>
            <Grid container spacing={2}>
              {program.impactMetrics.map((m) => (
                <Grid key={m.name} size={{ xs: 6, md: 3 }}>
                  <Card><CardContent sx={{ textAlign: 'center' }}>
                    <Typography variant="h4" color="primary">{m.value}{m.unit ? ` ${m.unit}` : ''}</Typography>
                    <Typography color="text.secondary">{m.name}</Typography>
                  </CardContent></Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {program.milestones.length > 0 && (
          <Box sx={{ mb: 4 }}>
            <Typography variant="h5" gutterBottom>Milestones</Typography>
            {program.milestones.map((m) => (
              <Card key={m.title} sx={{ mb: 1 }}>
                <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography fontWeight={600}>{m.title}</Typography>
                    {m.targetDate && <Typography variant="caption" color="text.secondary">Target: {new Date(m.targetDate).toLocaleDateString()}</Typography>}
                  </Box>
                  {m.completedAt && <Chip label="Completed" color="success" size="small" />}
                </CardContent>
              </Card>
            ))}
          </Box>
        )}

        {program.projects.length > 0 && (
          <Box sx={{ mb: 4 }}>
            <Typography variant="h5" gutterBottom>Projects</Typography>
            <Grid container spacing={2}>
              {program.projects.map((p) => (
                <Grid key={p.id} size={{ xs: 12, md: 6 }}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6">{getLocalized(p.name, i18n.language)}</Typography>
                      <Chip label={p.status} size="small" sx={{ mt: 1 }} />
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {program.activities.length > 0 && (
          <Box>
            <Typography variant="h5" gutterBottom>Recent Activities</Typography>
            {program.activities.map((a) => (
              <Card key={a.id} sx={{ mb: 1 }}>
                <CardContent>
                  <Typography fontWeight={600}>{getLocalized(a.title, i18n.language)}</Typography>
                  {a.location && <Typography variant="body2" color="text.secondary">{a.location}</Typography>}
                </CardContent>
              </Card>
            ))}
          </Box>
        )}
      </Container>
    </>
  );
}
