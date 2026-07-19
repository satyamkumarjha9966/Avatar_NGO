import { Link as RouterLink } from 'react-router-dom';
import {
  Box, Container, Link, Typography, Grid2 as Grid,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { appConfig } from '@/config/app';

const footerSections = [
  {
    title: 'About',
    links: [
      { label: 'About Us', path: '/about' },
      { label: 'Our Story', path: '/our-story' },
      { label: 'Mission & Vision', path: '/mission' },
      { label: 'Management Team', path: '/management-team' },
      { label: 'Board Members', path: '/board-members' },
    ],
  },
  {
    title: 'Programs',
    links: [
      { label: 'Programs', path: '/programs' },
      { label: 'Projects', path: '/projects' },
      { label: 'Impact', path: '/impact' },
      { label: 'Success Stories', path: '/success-stories' },
      { label: 'Events', path: '/events' },
    ],
  },
  {
    title: 'Get Involved',
    links: [
      { label: 'Donate', path: '/donate' },
      { label: 'Become a Member', path: '/become-a-member' },
      { label: 'Volunteer', path: '/volunteer' },
      { label: 'Partner With Us', path: '/partner-with-us' },
      { label: 'Campaigns', path: '/campaigns' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Blog', path: '/blog' },
      { label: 'News', path: '/news' },
      { label: 'Gallery', path: '/gallery' },
      { label: 'Videos', path: '/videos' },
      { label: 'FAQs', path: '/faqs' },
    ],
  },
  {
    title: 'Transparency',
    links: [
      { label: 'Annual Reports', path: '/annual-reports' },
      { label: 'Audit Reports', path: '/audit-reports' },
      { label: 'Financial Transparency', path: '/financial-transparency' },
      { label: 'Verify', path: '/verify' },
      { label: 'Policies', path: '/policies' },
    ],
  },
];

export function PublicFooter() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  return (
    <Box component="footer" sx={{ bgcolor: 'grey.900', color: 'grey.100', py: 6, mt: 'auto' }}>
      <Container maxWidth="lg">
        <Grid container spacing={4} sx={{ mb: 4 }}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Typography variant="h6" gutterBottom>{appConfig.name}</Typography>
            <Typography variant="body2" color="grey.400">{t('app.tagline')}</Typography>
          </Grid>
          {footerSections.map((section) => (
            <Grid key={section.title} size={{ xs: 6, sm: 4, md: 2 }}>
              <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 700 }}>{section.title}</Typography>
              {section.links.map((link) => (
                <Box key={link.path} sx={{ mb: 0.5 }}>
                  <Link component={RouterLink} to={link.path} color="grey.400" underline="hover" variant="body2">{link.label}</Link>
                </Box>
              ))}
            </Grid>
          ))}
        </Grid>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, borderTop: 1, borderColor: 'grey.800', pt: 3 }}>
          <Link component={RouterLink} to="/privacy-policy" color="grey.400" underline="hover" variant="body2">{t('footer.privacy')}</Link>
          <Link component={RouterLink} to="/terms" color="grey.400" underline="hover" variant="body2">{t('footer.terms')}</Link>
          <Link component={RouterLink} to="/refund-policy" color="grey.400" underline="hover" variant="body2">Refund Policy</Link>
        </Box>
        <Typography variant="body2" color="grey.500" sx={{ mt: 2 }}>© {year} {appConfig.name}. {t('footer.rights')}</Typography>
      </Container>
    </Box>
  );
}
