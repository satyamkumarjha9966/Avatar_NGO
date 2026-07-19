import { Box, Typography, Card, CardContent, Grid2 as Grid, LinearProgress, Button, Chip } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink } from 'react-router-dom';
import { Seo } from '@/components/Seo';
import { fetchPublicCampaigns, formatAmount } from '@/services/campaigns';
import { useTranslation } from 'react-i18next';

export function CampaignListPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'hi' ? 'hi' : 'en';
  const { data: campaigns, isLoading } = useQuery({ queryKey: ['campaigns'], queryFn: fetchPublicCampaigns });

  return (
    <Box>
      <Seo title={t('home.campaignsTitle', 'Crowdfunding Campaigns')} />
      <Typography variant="h3" gutterBottom>Crowdfunding Campaigns</Typography>
      <Typography color="text.secondary" paragraph>Support our active campaigns and make a direct impact.</Typography>
      {isLoading ? <Typography>Loading...</Typography> : (
        <Grid container spacing={3}>
          {campaigns?.map((c) => {
            const progress = Math.min(100, Math.round((c.collectedAmountPaise / c.targetAmountPaise) * 100));
            return (
              <Grid key={c.id} size={{ xs: 12, md: 6 }}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="h6">{c.name[lang] ?? c.name.en}</Typography>
                      {c.isFeatured && <Chip label="Featured" color="primary" size="small" />}
                    </Box>
                    <Typography variant="body2" color="text.secondary" paragraph>{c.summary[lang] ?? c.summary.en}</Typography>
                    <LinearProgress variant="determinate" value={progress} sx={{ mb: 1, height: 8, borderRadius: 4 }} />
                    <Typography variant="body2">{formatAmount(c.collectedAmountPaise)} raised of {formatAmount(c.targetAmountPaise)} · {c.donorCount} donors</Typography>
                    <Button component={RouterLink} to={`/campaigns/${c.slug}`} variant="contained" sx={{ mt: 2 }}>View Campaign</Button>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}
    </Box>
  );
}
