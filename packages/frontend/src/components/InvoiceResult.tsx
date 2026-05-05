import React from 'react';
import {
  Box, Typography, Chip, Divider,
  Table, TableBody, TableCell, TableHead, TableRow,
  LinearProgress, Paper,
} from '@mui/material';
import type { Invoice } from '../types';

function TrustScoreBadge({ score }: { score: number }) {
  const color = score >= 70 ? 'success' : score >= 40 ? 'warning' : 'error';
  const barColor = score >= 70 ? 'success' : score >= 40 ? 'warning' : 'error';
  return (
    <Box>
      <Box display="flex" justifyContent="space-between" mb={0.5}>
        <Typography variant="body2" color="text.secondary">Trust Score</Typography>
        <Chip label={`${score}/100`} color={color} size="small" />
      </Box>
      <LinearProgress variant="determinate" value={score} color={barColor} sx={{ borderRadius: 1, height: 8 }} />
    </Box>
  );
}

export default function InvoiceResult({ invoice }: { invoice: Invoice }) {
  const data = invoice.parsedData;
  const profile = invoice.vendorRiskProfile;
  const isApproved = invoice.status === 'APPROVED';
  const isPending = invoice.status === 'PENDING_REVIEW';

  return (
    <Box mt={3} display="flex" flexDirection="column" gap={2}>

      {/* Decision banner */}
      <Box display="flex" justifyContent="space-between" alignItems="center">
        <Typography variant="h6" fontWeight={700}>Invoice Result</Typography>
        <Chip
          label={isPending ? 'PENDING HUMAN REVIEW' : isApproved ? 'AUTO APPROVED' : invoice.status}
          color={isPending ? 'warning' : isApproved ? 'success' : 'error'}
        />
      </Box>

      {/* Vendor & invoice details */}
      {data && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>VENDOR</Typography>
          <Typography fontWeight={600}>{data.vendorName}</Typography>
          {data.vendorAddress && <Typography variant="body2" color="text.secondary">{data.vendorAddress}</Typography>}

          <Divider sx={{ my: 1.5 }} />

          <Box display="flex" gap={4}>
            <Box>
              <Typography variant="caption" color="text.secondary">Invoice #</Typography>
              <Typography variant="body2">{data.invoiceNumber}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Date</Typography>
              <Typography variant="body2">{data.invoiceDate ?? '—'}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Total</Typography>
              <Typography variant="body2" fontWeight={700}>{data.currency} {data.totalAmount.toLocaleString()}</Typography>
            </Box>
          </Box>

          {/* Line items */}
          {data.lineItems.length > 0 && (
            <>
              <Divider sx={{ my: 1.5 }} />
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>LINE ITEMS</Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Description</TableCell>
                    <TableCell align="right">Qty</TableCell>
                    <TableCell align="right">Unit Price</TableCell>
                    <TableCell align="right">Amount</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.lineItems.map((item, i) => (
                    <TableRow key={i}>
                      <TableCell>{item.description}</TableCell>
                      <TableCell align="right">{item.quantity ?? '—'}</TableCell>
                      <TableCell align="right">{item.unitPrice != null ? `${data.currency} ${item.unitPrice}` : '—'}</TableCell>
                      <TableCell align="right">{data.currency} {item.amount.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </Paper>
      )}

      {/* Risk profile */}
      {profile && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>RISK PROFILE</Typography>
          <TrustScoreBadge score={profile.trustScore} />

          <Box mt={1.5} display="flex" gap={1} flexWrap="wrap">
            <Chip
              label={profile.vendorVerified ? 'Vendor Verified' : 'Vendor Unverified'}
              color={profile.vendorVerified ? 'success' : 'warning'}
              size="small"
              variant="outlined"
            />
          </Box>

          {profile.redFlags.length > 0 && (
            <Box mt={1.5}>
              <Typography variant="caption" color="error" fontWeight={600}>RED FLAGS</Typography>
              {profile.redFlags.map((flag, i) => (
                <Typography key={i} variant="body2" color="error">• {flag}</Typography>
              ))}
            </Box>
          )}

          {profile.pricingAnomalies.length > 0 && (
            <Box mt={1}>
              <Typography variant="caption" color="warning.main" fontWeight={600}>PRICING ANOMALIES</Typography>
              {profile.pricingAnomalies.map((a, i) => (
                <Typography key={i} variant="body2" color="warning.main">• {a}</Typography>
              ))}
            </Box>
          )}

          <Box mt={1.5}>
            <Typography variant="caption" color="text.secondary">SUMMARY</Typography>
            <Typography variant="body2">{profile.summary}</Typography>
          </Box>

          {invoice.decision && (
            <Box mt={1.5}>
              <Typography variant="caption" color="text.secondary">DECISION BY</Typography>
              <Typography variant="body2" fontWeight={600}>
                {invoice.decision === 'AUTO' ? 'Automated System' : 'Human Reviewer'}
              </Typography>
            </Box>
          )}
        </Paper>
      )}
    </Box>
  );
}
