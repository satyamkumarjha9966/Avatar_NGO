import { Box, Typography, Card, CardContent, Grid2 as Grid, Chip, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Seo } from '@/components/Seo';
import { fetchPublicPrograms } from '@/services/programs';
import { useTranslation } from 'react-i18next';
import { appConfig } from '@/config/app';

export function ProgramsPublicPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'hi' ? 'hi' : 'en';
  const { data: programs, isLoading } = useQuery({ queryKey: ['public-programs'], queryFn: fetchPublicPrograms });

  return (
    <Box>
      <Seo title={t('nav.programs', 'Our Programs')} canonical={`${appConfig.publicSiteUrl}/programs`} />
      <Typography variant="h3" gutterBottom>{t('nav.programs', 'Our Programs')}</Typography>
      <Typography color="text.secondary" paragraph>
        Explore our community development programs making a lasting impact.
      </Typography>
      {isLoading ? (
        <Typography>Loading...</Typography>
      ) : !programs?.length ? (
        <Typography color="text.secondary">No programs available at this time.</Typography>
      ) : (
        <Grid container spacing={3}>
          {programs.map((p) => (
            <Grid key={p.id} size={{ xs: 12, md: 6 }}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="h6">{p.name[lang] ?? p.name.en}</Typography>
                    {p.isFeatured && <Chip label="Featured" color="primary" size="small" />}
                  </Box>
                  {p.category && (
                    <Chip label={p.category} size="small" variant="outlined" sx={{ mb: 1 }} />
                  )}
                  <Typography variant="body2" color="text.secondary" paragraph>
                    {p.summary[lang] ?? p.summary.en}
                  </Typography>
                  {p.impactMetrics.length > 0 && (
                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
                      {p.impactMetrics.slice(0, 2).map((m) => (
                        <Typography key={m.name} variant="body2">
                          <strong>{m.value.toLocaleString()}</strong> {m.name}
                          {m.unit ? ` (${m.unit})` : ''}
                        </Typography>
                      ))}
                    </Box>
                  )}
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {p.beneficiaryCount} beneficiaries enrolled
                  </Typography>
                  <Button component={RouterLink} to={`/programs/${p.slug}`} variant="contained" size="small">View Program</Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
