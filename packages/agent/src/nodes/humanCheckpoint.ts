import { interrupt } from '@langchain/langgraph';
import type { InvoiceState } from '../lib/state';

export default async function humanCheckpointNode(state: InvoiceState): Promise<Partial<InvoiceState>> {
  console.log('--- FLAGGED FOR HUMAN REVIEW ---');
  console.log('Trust score:', state.vendorRiskProfile?.trustScore);
  console.log('Red flags:', state.vendorRiskProfile?.redFlags);

  // Pauses the graph. Execution resumes when Command({ resume: decision }) is passed.
  const decision = interrupt({
    trustScore: state.vendorRiskProfile?.trustScore,
    redFlags: state.vendorRiskProfile?.redFlags,
    summary: state.vendorRiskProfile?.summary,
  });

  const approved = decision === 'APPROVE';
  console.log(`--- HUMAN DECISION: ${decision} ---`);
  return {
    status: approved ? 'APPROVED' : 'REJECTED',
    decision: 'HUMAN',
  };
}
