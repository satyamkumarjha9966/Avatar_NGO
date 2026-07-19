import { useState } from 'react';
import { Box, TextField, Button, Alert } from '@mui/material';

export function NewsletterSignup() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (email) setSubmitted(true);
  }

  if (submitted) {
    return <Alert severity="success">Thank you for subscribing to our newsletter!</Alert>;
  }

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }} aria-label="Newsletter signup">
      <TextField
        type="email"
        label="Your email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        size="small"
        sx={{ flex: 1, minWidth: 200 }}
        inputProps={{ 'aria-label': 'Email address for newsletter' }}
      />
      <Button type="submit" variant="contained">Subscribe</Button>
    </Box>
  );
}
