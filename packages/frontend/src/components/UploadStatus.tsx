import React from 'react';
import { Alert, AlertTitle, CircularProgress, Box, Typography } from '@mui/material';
import type { Invoice } from '../types';
import InvoiceResult from './InvoiceResult';
import HumanReviewPanel from './HumanReviewPanel';

type UploadStatusProps = {
  uploadStatus: 'IDLE' | 'UPLOADING' | 'SUCCESS' | 'PENDING_REVIEW' | 'ERROR';
  uploadedInvoice: Invoice | null;
  errorCode: string | null;
  threadId: string | null;
  onReviewDecision: (finalInvoice: Invoice) => void;
};

export default function UploadStatus({
  uploadStatus,
  uploadedInvoice,
  errorCode,
  threadId,
  onReviewDecision,
}: UploadStatusProps) {
  if (uploadStatus === 'UPLOADING') {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" flexDirection="column" gap={2} mt={2}>
        <CircularProgress />
        <Typography color="primary">Processing invoice — this may take a moment...</Typography>
      </Box>
    );
  }

  if (uploadStatus === 'PENDING_REVIEW' && uploadedInvoice && threadId) {
    return (
      <>
        <InvoiceResult invoice={uploadedInvoice} />
        <HumanReviewPanel invoice={uploadedInvoice} threadId={threadId} onDecision={onReviewDecision} />
      </>
    );
  }

  if (uploadStatus === 'SUCCESS' && uploadedInvoice) {
    return <InvoiceResult invoice={uploadedInvoice} />;
  }

  if (uploadStatus === 'ERROR') {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        <AlertTitle>
          {errorCode === 'NOT_AN_INVOICE' ? 'Not an Invoice' : 'Upload Failed'}
        </AlertTitle>
        {errorCode === 'NOT_AN_INVOICE'
          ? 'This PDF does not appear to be an invoice. Please upload a valid invoice document.'
          : 'Something went wrong. Please try again.'}
      </Alert>
    );
  }

  return null;
}
