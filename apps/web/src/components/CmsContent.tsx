import { Box, Container, Typography, Skeleton } from '@mui/material';
import type { LocalizedHtml } from '@avataar/shared-types';
import { getLocalized } from '@/services/public';

interface CmsContentProps {
  content: LocalizedHtml;
  lang: string;
}

export function CmsContent({ content, lang }: CmsContentProps) {
  const html = getLocalized(content, lang);
  return (
    <Box
      className="cms-content"
      sx={{
        '& h2': { mt: 3, mb: 1, fontWeight: 600 },
        '& p': { mb: 2, lineHeight: 1.7 },
        '& img': { maxWidth: '100%', borderRadius: 1 },
        '& a': { color: 'primary.main' },
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
}

export function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <Box sx={{ bgcolor: 'primary.main', color: 'white', py: 6, mb: 4 }}>
      <Container maxWidth="lg">
        <Typography variant="h3" component="h1" gutterBottom>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="h6" sx={{ opacity: 0.9 }}>
            {subtitle}
          </Typography>
        )}
      </Container>
    </Box>
  );
}

export function PageLoader() {
  return (
    <Container maxWidth="lg" sx={{ py: 8 }}>
      <Skeleton variant="text" height={48} width="60%" />
      <Skeleton variant="rectangular" height={200} sx={{ mt: 2 }} />
    </Container>
  );
}
