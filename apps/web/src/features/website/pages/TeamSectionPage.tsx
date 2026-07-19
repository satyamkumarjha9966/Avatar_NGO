import { Container, Typography, Card, CardContent, Grid2 as Grid } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/Seo';
import { PageHeader, PageLoader } from '@/components/CmsContent';
import { fetchTeam, getLocalized } from '@/services/public';
import { appConfig } from '@/config/app';

interface TeamSectionPageProps {
  memberType: 'management' | 'board';
  title: string;
  subtitle: string;
  path: string;
}

export function TeamSectionPage({ memberType, title, subtitle, path }: TeamSectionPageProps) {
  const { i18n } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: ['public-team', memberType],
    queryFn: () => fetchTeam(memberType),
  });

  return (
    <>
      <Seo title={title} canonical={`${appConfig.publicSiteUrl}${path}`} />
      <PageHeader title={title} subtitle={subtitle} />
      <Container maxWidth="lg" sx={{ py: 4, pb: 8 }}>
        {isLoading ? <PageLoader /> : (
          <Grid container spacing={3}>
            {data?.map((member) => (
              <Grid key={member.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <Card>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <Typography variant="h6">{getLocalized(member.name, i18n.language)}</Typography>
                    <Typography color="primary">{getLocalized(member.role, i18n.language)}</Typography>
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
