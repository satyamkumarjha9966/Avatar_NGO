import { Box, Typography, Button, Card, CardContent } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

interface CtaSectionProps {
  title: string;
  description: string;
  primaryLabel: string;
  primaryTo: string;
  secondaryLabel?: string;
  secondaryTo?: string;
  color?: string;
}

export function CtaSection({ title, description, primaryLabel, primaryTo, secondaryLabel, secondaryTo, color = 'primary.main' }: CtaSectionProps) {
  return (
    <Card sx={{ bgcolor: color, color: 'white', mb: 4 }}>
      <CardContent sx={{ textAlign: 'center', py: 5 }}>
        <Typography variant="h4" component="h2" gutterBottom>{title}</Typography>
        <Typography sx={{ mb: 3, opacity: 0.9, maxWidth: 600, mx: 'auto' }}>{description}</Typography>
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Button component={RouterLink} to={primaryTo} variant="contained" color="secondary" size="large">{primaryLabel}</Button>
          {secondaryLabel && secondaryTo && (
            <Button component={RouterLink} to={secondaryTo} variant="outlined" size="large" sx={{ color: 'white', borderColor: 'white' }}>{secondaryLabel}</Button>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
