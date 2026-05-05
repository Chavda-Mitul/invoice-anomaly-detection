import { Router } from 'express';
import { randomUUID } from 'crypto';
import type { Invoice } from '../types';
import { uploadMiddleware } from '../config/multer';
import { invoiceGraph } from '@sentinel/agent';

const router = Router();

router.post('/', uploadMiddleware.single('invoice'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No PDF file uploaded' });
  }

  const threadId = randomUUID();
  const config = { configurable: { thread_id: threadId } };

  const invoice: Invoice = {
    filename: req.file.filename,
    uploadDate: new Date(),
    status: 'UPLOADED',
  };

  try {
    const result = await invoiceGraph.invoke(
      {
        filePath: req.file.path,
        rawText: '',
        structuredInvoice: null,
        searchableItems: [],
        vendorRiskProfile: null,
        decision: null,
        finalized: false,
        status: 'UPLOADED',
      },
      config
    );

    // Detect if graph paused at humanCheckpoint
    const graphState = await invoiceGraph.getState(config);
    const isInterrupted = graphState.next.length > 0;

    if (isInterrupted) {
      return res.status(200).json({
        status: 'PENDING_REVIEW',
        threadId,
        invoice: {
          ...invoice,
          status: 'PENDING_REVIEW',
          parsedData: result.structuredInvoice,
          vendorRiskProfile: result.vendorRiskProfile,
          searchableItems: result.searchableItems,
          decision: null,
          finalized: false,
        },
      });
    }

    return res.status(200).json({
      status: 'COMPLETED',
      invoice: {
        ...invoice,
        status: result.status,
        decision: result.decision,
        parsedData: result.structuredInvoice,
        searchableItems: result.searchableItems,
        vendorRiskProfile: result.vendorRiskProfile,
        finalized: result.finalized,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_AN_INVOICE') {
      return res.status(422).json({ error: 'NOT_AN_INVOICE' });
    }
    console.error('Invoice processing failed:', error);
    return res.status(500).json({ error: 'Invoice processing failed', details: String(error) });
  }
});

export default router;
