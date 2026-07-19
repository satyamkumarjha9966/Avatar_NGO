import { useParams, useNavigate } from 'react-router-dom';
import { Box, Typography, Card, CardContent, LinearProgress, Button, Grid2 as Grid, Chip, List, ListItem, ListItemText } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Seo } from '@/components/Seo';
import { fetchCampaignBySlug, formatAmount } from '@/services/campaigns';
import { useTranslation } from 'react-i18next';

export function CampaignDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const lang = i18n.language === 'hi' ? 'hi' : 'en';

  const { data: campaign, isLoading } = useQuery({
    queryKey: ['campaign', slug],
    queryFn: () => fetchCampaignBySlug(slug!),
    enabled: !!slug,
  });

  if (isLoading || !campaign) return <Typography>Loading...</Typography>;

  return (
    <Box>
      <Seo title={campaign.name[lang] ?? campaign.name.en} description={campaign.summary[lang] ?? campaign.summary.en} />
      <Typography variant="h3" gutterBottom>{campaign.name[lang] ?? campaign.name.en}</Typography>
      <Typography color="text.secondary" paragraph>{campaign.summary[lang] ?? campaign.summary.en}</Typography>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <LinearProgress variant="determinate" value={campaign.progressPercent} sx={{ mb: 2, height: 10, borderRadius: 5 }} />
              <Grid container spacing={2}>
                <Grid size={4}><Typography variant="h6">{formatAmount(campaign.collectedAmountPaise)}</Typography><Typography variant="caption">Raised</Typography></Grid>
                <Grid size={4}><Typography variant="h6">{formatAmount(campaign.targetAmountPaise)}</Typography><Typography variant="caption">Target</Typography></Grid>
                <Grid size={4}><Typography variant="h6">{campaign.donorCount}</Typography><Typography variant="caption">Donors</Typography></Grid>
              </Grid>
              <Typography variant="body2" sx={{ mt: 2 }}>{campaign.daysRemaining} days remaining</Typography>
              <Button variant="contained" size="large" sx={{ mt: 2 }} onClick={() => navigate('/donate', { state: { campaignId: campaign.id, purpose: `Campaign: ${campaign.name.en}` } })}>
                Donate to this Campaign
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Story</Typography>
              <Typography>{campaign.story[lang] ?? campaign.story.en}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          {campaign.updates.length > 0 && (
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>Updates</Typography>
                <List dense>
                  {campaign.updates.map((u) => (
                    <ListItem key={u.id}><ListItemText primary={u.title[lang] ?? u.title.en} secondary={new Date(u.publishedAt).toLocaleDateString()} /></ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          )}
          {campaign.donorWall.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Donor Wall</Typography>
                {campaign.donorWall.map((d, i) => (
                  <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                    <Typography variant="body2">{d.donorName}</Typography>
                    <Chip label={formatAmount(d.amountPaise)} size="small" />
                  </Box>
                ))}
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>
    </Box>
  );
}
