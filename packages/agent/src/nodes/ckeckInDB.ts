import { pool, tableReady } from '../lib/db';
import type { InvoiceState } from '../lib/state';
import type { SearchableItem } from '../lib/schema';

const PRICE_DEVIATION_THRESHOLD = 0.05; // ±5%

type ProductRow = { unit_price: string };

// Returns the most recent unit price for this product+vendor pair, or null if never seen
async function getLastKnownPrice(productName: string, vendor: string): Promise<number | null> {
  const { rows } = await pool.query<ProductRow>(
    `SELECT unit_price FROM products
     WHERE product_name = $1 AND vendor = $2
     ORDER BY purchase_date DESC NULLS LAST
     LIMIT 1`,
    [productName, vendor],
  );
  return rows[0] ? parseFloat(rows[0].unit_price) : null;
}

function exceedsThreshold(current: number, historical: number): boolean {
  return Math.abs(current - historical) / historical > PRICE_DEVIATION_THRESHOLD;
}

export async function checkInDBNode(state: InvoiceState): Promise<Partial<InvoiceState>> {
  console.log('--- CHECKING PRODUCT HISTORY ---');

  await tableReady;

  const invoice = state.structuredInvoice;
  if (!invoice) {
    throw new Error('HISTORY_CHECK_FAILED: structuredInvoice is null');
  }

  const flaggedItems: SearchableItem[] = [];

  for (const item of invoice.lineItems) {
    // Fees and services don't need price history tracking
    if (item.category !== 'PRODUCT') {
      console.log(`  [SKIP]     "${item.cleanedName}" — ${item.category}`);
      continue;
    }

    // Use original description as the stable DB key — cleanedName is LLM-generated
    // and non-deterministic, so it cannot be a reliable lookup key.
    const lastKnownPrice = await getLastKnownPrice(item.description, invoice.vendorName);

    if (lastKnownPrice === null) {
      // Case 1 — New product: never seen for this vendor
      console.log(`  [NEW]      "${item.cleanedName}" — no history found`);
      flaggedItems.push({
        productName: item.description,
        cleanedName: item.cleanedName,
        category: item.category,
        quantity: item.quantity ?? null,
        unitPrice: item.unitPrice ?? null,
        purchaseDate: invoice.invoiceDate ?? null,
        vendor: invoice.vendorName,
        vendorLocation: invoice.vendorAddress ?? null,
        verificationStatus: 'NEW_PRODUCT',
        lastKnownPrice: null,
      });
    } else if (item.unitPrice == null || exceedsThreshold(item.unitPrice, lastKnownPrice)) {
      // Case 2 — Price mismatch: deviation > 5%
      console.log(
        `  [MISMATCH] "${item.cleanedName}" — last ₹${lastKnownPrice}, current ₹${item.unitPrice ?? 'n/a'}`,
      );
      flaggedItems.push({
        productName: item.description,
        cleanedName: item.cleanedName,
        category: item.category,
        quantity: item.quantity ?? null,
        unitPrice: item.unitPrice ?? null,
        purchaseDate: invoice.invoiceDate ?? null,
        vendor: invoice.vendorName,
        vendorLocation: invoice.vendorAddress ?? null,
        verificationStatus: 'PRICE_MISMATCH',
        lastKnownPrice,
      });
    } else {
      // Case 3 — Validated: price within ±5% of history
      console.log(
        `  [OK]       "${item.cleanedName}" — ₹${item.unitPrice} within 5% of ₹${lastKnownPrice}`,
      );
    }
  }

  if (flaggedItems.length > 0) {
    console.log(`--- ${flaggedItems.length} item(s) flagged for enrichment ---`);
    return { searchableItems: flaggedItems, status: 'NEEDS_ENRICHMENT' };
  }

  console.log('--- ALL ITEMS MATCHED HISTORY ---');
  return { searchableItems: [], status: 'HISTORY_MATCHED' };
}
