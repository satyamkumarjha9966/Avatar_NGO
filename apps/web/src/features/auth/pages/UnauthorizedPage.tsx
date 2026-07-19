import { Container, Typography } from '@mui/material';

export function UnauthorizedPage() {
  return (
    <Container maxWidth="sm" sx={{ py: 8, textAlign: 'center' }}>
      <Typography variant="h3" gutterBottom>
        403
      </Typography>
      <Typography color="text.secondary">
        You do not have permission to access this page.
      </Typography>
    </Container>
  );
}
