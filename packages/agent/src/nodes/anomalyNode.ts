import { InvoiceStateAnnotation } from "../graph";

export async function anomalyNode(state: typeof InvoiceStateAnnotation.State) {
  if (state.status === 'INVALID_MATH') {
    return { status: 'REJECTED_INVALID_MATH' };
  }

  // checkInDB already determined whether enrichment is needed based on product history.
  // Pass NEEDS_ENRICHMENT through unchanged; convert HISTORY_MATCHED to READY_TO_FINALIZE.
  if (state.status === 'NEEDS_ENRICHMENT') {
    console.log('--- ANOMALY: flagged items require enrichment ---');
    return { status: 'NEEDS_ENRICHMENT' };
  }

  console.log('--- ANOMALY: all items validated, ready to finalize ---');
  return { status: 'READY_TO_FINALIZE' };
}
