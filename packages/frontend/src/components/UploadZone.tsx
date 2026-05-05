// src/components/UploadZone.tsx
import React, { useState, useCallback } from 'react';
import { Box, Typography } from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';

type UploadZoneProps = {
  onFileSelect: (file: File) => void;
};

export default function UploadZone({ onFileSelect }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        onFileSelect(e.dataTransfer.files[0]);
      }
    },
    [onFileSelect]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <Box
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      sx={{
        border: '2px dashed',
        borderColor: isDragging ? 'primary.main' : 'grey.400',
        backgroundColor: isDragging ? 'primary.50' : 'transparent',
        borderRadius: 2,
        p: 6,
        textAlign: 'center',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        '&:hover': {
          borderColor: 'primary.light',
          backgroundColor: 'grey.50',
        },
      }}
      component="label"
    >
      <input type="file" accept=".pdf" onChange={handleFileChange} style={{ display: 'none' }} id="file-upload" />
      <CloudUploadIcon sx={{ fontSize: 64, color: isDragging ? 'primary.main' : 'text.secondary', mb: 2 }} />
      <Typography variant="h6" color="text.secondary">
        {isDragging ? 'Drop your invoice here' : 'Click or drag a PDF to upload'}
      </Typography>
    </Box>
  );
}
