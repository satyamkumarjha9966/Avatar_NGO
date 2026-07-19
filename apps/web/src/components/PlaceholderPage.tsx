import { Container, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

interface PlaceholderPageProps {
  titleKey: string;
}

export function PlaceholderPage({ titleKey }: PlaceholderPageProps) {
  const { t } = useTranslation();

  return (
    <Container maxWidth="lg" sx={{ py: 8 }}>
      <Typography variant="h3" component="h1" gutterBottom>
        {t(titleKey, titleKey)}
      </Typography>
      <Typography color="text.secondary">
        This page will be fully implemented in upcoming phases.
      </Typography>
    </Container>
  );
}
