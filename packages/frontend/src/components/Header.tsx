// src/components/Header.tsx
import { Typography } from '@mui/material';

export default function Header() {
  return (
    <Typography variant="h4" component="h1" align="center" color="primary" gutterBottom sx={{ fontWeight: 'bold', mb: 4 }}>
      SentinelInvoice
    </Typography>
  );
}
