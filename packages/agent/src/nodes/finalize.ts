import { pool, tableReady } from '../lib/db';
import type { InvoiceState } from '../lib/state';

export default async function finalizeNode(state: InvoiceState): Promise<Partial<InvoiceState>> {
  console.log('--- FINALIZING ---');

  const invoice = state.structuredInvoice;
  const profile = state.vendorRiskProfile;

  console.log('Vendor:      ', invoice?.vendorName);
  console.log('Total:       ', invoice?.currency, invoice?.totalAmount);
  console.log('Invoice #:   ', invoice?.invoiceNumber);
  console.log('Trust Score: ', profile?.trustScore);
  console.log('Decision:    ', state.decision);

  // Only upsert when enrichment ran (searchableItems were flagged) and the vendor passed
  if (
    invoice &&
    profile &&
    state.searchableItems.length > 0 &&
    profile.trustScore >= 70 &&
    profile.redFlags.length === 0
  ) {
    await tableReady;
    await upsertVerifiedProducts(state);
  } else if (state.searchableItems.length > 0) {
    console.log('⚠️  Skipping DB update — vendor did not pass trust check.');
  }

  return { finalized: true };
}

async function upsertVerifiedProducts(state: InvoiceState): Promise<void> {
  const invoice = state.structuredInvoice!;
  const verifiedPrices = state.vendorRiskProfile?.verifiedPrices ?? [];

  console.log('--- UPSERTING VERIFIED PRODUCTS ---');

  for (const item of state.searchableItems) {
    // Find the enrichment result for this specific item
    const priceResult = verifiedPrices.find(
      (vp) => vp.productName.toLowerCase() === item.productName.toLowerCase(),
    );

    if (!priceResult) {
      console.log(`  [SKIP] "${item.productName}" — no enrichment result found`);
      continue;
    }

    if (!priceResult.priceVerified || priceResult.marketPrice == null) {
      console.log(
        `  [SKIP] "${item.productName}" — price not verified by enrichment (flagged as anomaly)`,
      );
      continue;
    }

    // Use the enrichment-confirmed market price, not the raw invoice price
    const confirmedPrice = priceResult.marketPrice;

    await pool.query(
      `INSERT INTO products (product_name, vendor, unit_price, quantity, vendor_location, purchase_date)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (product_name, vendor)
       DO UPDATE SET
         unit_price      = EXCLUDED.unit_price,
         quantity        = EXCLUDED.quantity, 
         vendor_location = EXCLUDED.vendor_location,
         purchase_date   = EXCLUDED.purchase_date`,
      [
        item.productName,
        invoice.vendorName,
        confirmedPrice,
        item.quantity,
        invoice.vendorAddress,
        invoice.invoiceDate,
      ],
    );

    const action = item.verificationStatus === 'NEW_PRODUCT' ? 'INSERTED' : 'UPDATED';
    console.log(`  [${action}] "${item.productName}" @ ₹${confirmedPrice}`);
  }

  console.log('--- DB UPSERT COMPLETE ---');
}
