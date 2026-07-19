import { Box, Container, Typography, Card, CardContent, Grid2 as Grid, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { Seo } from '@/components/Seo';
import { PageHeader } from '@/components/CmsContent';
import { appConfig } from '@/config/app';

const VERIFY_LINKS = [
  { title: 'Donation Verification', description: 'Verify your donation receipt authenticity.', path: '/verify/donation' },
  { title: 'Member ID Verification', description: 'Verify an Avataar member ID card.', path: '/verify/member' },
  { title: 'Certificate Verification', description: 'Verify membership certificates.', path: '/verify/certificate' },
];

export function VerifyHubPage() {
  return (
    <>
      <Seo title="Verify" canonical={`${appConfig.publicSiteUrl}/verify`} />
      <PageHeader title="Verification" subtitle="Verify donations, memberships, and certificates" />
      <Container maxWidth="md" sx={{ py: 4, pb: 8 }}>
        <Grid container spacing={3}>
          {VERIFY_LINKS.map((item) => (
            <Grid key={item.path} size={{ xs: 12 }}>
              <Card>
                <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                  <Box>
                    <Typography variant="h6">{item.title}</Typography>
                    <Typography color="text.secondary">{item.description}</Typography>
                  </Box>
                  <Button component={RouterLink} to={item.path} variant="contained">Verify</Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </>
  );
}
