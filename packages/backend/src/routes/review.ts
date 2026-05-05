import { Router } from 'express';
import { Command } from '@langchain/langgraph';
import { invoiceGraph } from '@sentinel/agent';

const router = Router();

router.post('/:threadId', async (req, res) => {
  const { threadId } = req.params;
  const { decision } = req.body as { decision: 'APPROVE' | 'REJECT' };

  if (!decision || !['APPROVE', 'REJECT'].includes(decision)) {
    return res.status(400).json({ error: 'decision must be APPROVE or REJECT' });
  }

  try {
    const config = { configurable: { thread_id: threadId } };
    const result = await invoiceGraph.invoke(new Command({ resume: decision }), config);

    return res.status(200).json({
      status: 'COMPLETED',
      invoice: {
        status: result.status,
        decision: result.decision,
        parsedData: result.structuredInvoice,
        vendorRiskProfile: result.vendorRiskProfile,
        searchableItems: result.searchableItems,
        finalized: result.finalized,
      },
    });
  } catch (error) {
    console.error('Review failed:', error);
    return res.status(500).json({ error: 'Review failed', details: String(error) });
  }
});

export default router;
