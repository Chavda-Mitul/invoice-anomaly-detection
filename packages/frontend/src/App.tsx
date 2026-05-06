import React, { useState } from 'react';
import { Container, Paper } from '@mui/material';
import Header from './components/Header';
import UploadZone from './components/UploadZone';
import UploadStatus from './components/UploadStatus';
import type { Invoice } from './types';

function App() {
  const [uploadStatus, setUploadStatus] = useState<'IDLE' | 'UPLOADING' | 'SUCCESS' | 'PENDING_REVIEW' | 'ERROR'>('IDLE');
  const [uploadedInvoice, setUploadedInvoice] = useState<Invoice | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [threadId, setThreadId] = useState<string | null>(null);

  const uploadFile = async (file: File) => {
    if (file.type !== 'application/pdf') {
      alert('Only PDF files are allowed');
      return;
    }
    setUploadStatus('UPLOADING');
    setErrorCode(null);
    setThreadId(null);
    const formData = new FormData();
    formData.append('invoice', file);
    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL ?? ''}/api/upload`, {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorCode(data.error ?? null);
        setUploadStatus('ERROR');
        return;
      }
      setUploadedInvoice(data.invoice);
      if (data.status === 'PENDING_REVIEW') {
        setThreadId(data.threadId);
        setUploadStatus('PENDING_REVIEW');
      } else {
        setUploadStatus('SUCCESS');
      }
    } catch (error) {
      console.error(error);
      setUploadStatus('ERROR');
    }
  };

  const handleReviewDecision = (finalInvoice: Invoice) => {
    setUploadedInvoice(finalInvoice);
    setUploadStatus('SUCCESS');
    setThreadId(null);
  };

  return (
    <Container maxWidth="md" sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', py: 4 }}>
      <Paper elevation={3} sx={{ p: 4, width: '100%', borderRadius: 2 }}>
        <Header />
        <UploadZone onFileSelect={uploadFile} />
        <UploadStatus
          uploadStatus={uploadStatus}
          uploadedInvoice={uploadedInvoice}
          errorCode={errorCode}
          threadId={threadId}
          onReviewDecision={handleReviewDecision}
        />
      </Paper>
    </Container>
  );
}

export default App;
