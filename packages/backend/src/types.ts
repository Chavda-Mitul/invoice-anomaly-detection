export interface Invoice {
  id?: string;
  filename: string;
  uploadDate: Date;
  status: 'UPLOADED' | 'PARSING' | 'VALIDATING' | 'ANOMALY_CHECK' | 'HUMAN_REVIEW' | 'COMPLETED' | 'FAILED';
  parsedData?: any; // To be refined in Phase 2
}
