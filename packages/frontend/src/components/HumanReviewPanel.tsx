import React, { useState } from 'react';
import { Box, Typography, Button, CircularProgress, Paper, Chip } from '@mui/material';
import type { Invoice } from '../types';

type Props = {
  invoice: Invoice;
  threadId: string;
  onDecision: (finalInvoice: Invoice) => void;
};

export default function HumanReviewPanel({ invoice, threadId, onDecision }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const profile = invoice.vendorRiskProfile;

  const submitDecision = async (decision: 'APPROVE' | 'REJECT') => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL ?? ''}/api/review/${threadId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'Review failed');
      onDecision(data.invoice);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper variant="outlined" sx={{ p: 2, mt: 2, borderColor: 'warning.main' }}>
      <Box display="flex" alignItems="center" gap={1} mb={2}>
        <Typography variant="subtitle1" fontWeight={700}>Human Review Required</Typography>
        <Chip label="PENDING" color="warning" size="small" />
      </Box>

      {profile && (
        <Box mb={2}>
          <Typography variant="body2">
            <strong>Trust Score:</strong> {profile.trustScore}/100
          </Typography>
          {profile.redFlags.length > 0 && (
            <Box mt={0.5}>
              <Typography variant="body2" color="error" fontWeight={600}>Red Flags:</Typography>
              {profile.redFlags.map((flag, i) => (
                <Typography key={i} variant="body2" color="error">• {flag}</Typography>
              ))}
            </Box>
          )}
          <Box mt={1}>
            <Typography variant="body2" color="text.secondary">{profile.summary}</Typography>
          </Box>
        </Box>
      )}

      {error && (
        <Typography color="error" variant="body2" mb={1}>{error}</Typography>
      )}

      <Box display="flex" gap={2}>
        <Button
          variant="contained"
          color="success"
          disabled={loading}
          onClick={() => submitDecision('APPROVE')}
          startIcon={loading ? <CircularProgress size={16} /> : null}
        >
          Approve
        </Button>
        <Button
          variant="contained"
          color="error"
          disabled={loading}
          onClick={() => submitDecision('REJECT')}
        >
          Reject
        </Button>
      </Box>
    </Paper>
  );
}
