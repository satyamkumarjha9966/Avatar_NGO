import { Container, Typography, Card, CardContent, Grid2 as Grid, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { PageHeader } from '@/components/CmsContent';
import { fetchPublicPrograms } from '@/services/programs';
import { getLocalized } from '@/services/public';
import { appConfig } from '@/config/app';

export function ProjectsPage() {
  const { i18n } = useTranslation();
  const { data: programs } = useQuery({ queryKey: ['public-programs'], queryFn: fetchPublicPrograms });

  return (
    <>
      <Seo title="Projects" canonical={`${appConfig.publicSiteUrl}/projects`} />
      <PageHeader title="Our Projects" subtitle="Active initiatives under our programs" />
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        <Grid container spacing={3}>
          {programs?.map((p) => (
            <Grid key={p.id} size={{ xs: 12, md: 6 }}>
              <Card>
                <CardContent>
                  <Typography variant="h6">{getLocalized(p.name, i18n.language)}</Typography>
                  <Typography color="text.secondary" paragraph>{getLocalized(p.summary, i18n.language)}</Typography>
                  <Button component={RouterLink} to={`/programs/${p.slug}`} size="small">View Program & Projects</Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </>
  );
}
