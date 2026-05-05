import type { InvoiceState } from '../lib/state';

export default async function autoApproveNode(state: InvoiceState): Promise<Partial<InvoiceState>> {
  console.log('--- AUTO APPROVED ---');
  return { status: 'APPROVED', decision: 'AUTO' };
}
