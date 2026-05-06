import { groqModel } from '../lib/model';
import { invoiceSchema } from '../lib/schema';
import type { InvoiceState } from '../lib/state';

const structuredModel = groqModel.withStructuredOutput(invoiceSchema, { name: 'extract_invoice_data' });

const SYSTEM_PROMPT = `You are an expert, highly adaptive invoice data extractor.
Your job is to extract structured fields from the raw OCR text of an invoice, adapting your strategy based on the document type.

### STEP 1: IDENTIFY DOCUMENT TYPE
Analyze the text to determine if it is:
A) A SIMPLE INVOICE: A standard bill from a single vendor (e.g., a SaaS subscription, a freelancer invoice, a single retail receipt).
B) A CONSOLIDATED INVOICE: A multi-page or combined receipt from a marketplace/platform (e.g., Blinkit, Amazon, Instacart) that contains multiple sub-invoices, multiple sellers, or repeated headers.

### STEP 2: EXTRACTION RULES based on type
If SIMPLE INVOICE:
- Extract the vendorName, invoiceNumber, date, totalAmount, and lineItems exactly as they appear.

If CONSOLIDATED INVOICE:
- VENDOR: Use the primary platform name (e.g., "Blinkit", "Amazon") as the overarching vendorName, ignoring sub-seller names.
- INVOICE NUMBER: Use the primary/first order ID or invoice number.
- LINE ITEMS: Merge all physical products from all sub-invoices into ONE single lineItems array.
- DEDUPLICATION: Watch out for platform fees (e.g., "Handling charge", "Delivery"). If the exact same fee is printed on multiple pages of the same order, extract it only ONCE or mathematically combine them so the final sum matches the actual money paid.

### UNIVERSAL FORMATTING RULES:
- Amounts: Numeric values only (e.g., 125.75) — no currency symbols.
- Dates: ISO 8601 format (YYYY-MM-DD).
- Missing data: Omit the field.

### LINE ITEM FIELDS (required for every item):
- description: The exact, full text as it appears on the invoice. Do not truncate.
- cleanedName: A stripped-down identifier with ONLY the Brand and the specific Model/Product Name. Remove all marketing adjectives, feature lists, pipe-separated specs, and SKU/ASIN codes (e.g., "| B0FRSLDQ5H"). Example: "Portronics Toad Ergo 4" not the 50-word marketing title. For fees/services use a short label like "Delivery Fee" or "GST".
- category: Classify each item as exactly one of:
  * "PRODUCT" — a physical or digital good being purchased
  * "SERVICE" — labor, consulting, repair, or subscription service
  * "SYSTEM_FEE" — shipping, delivery, handling charges, taxes, or platform fees

CRITICAL INSTRUCTION: Output ONLY the requested JSON. No conversational text.`;

export async function extractNode(state: InvoiceState): Promise<Partial<InvoiceState>> {
  console.log('--- EXTRACTING FIELDS ---');
  
  if (!state.rawText) {
      throw new Error("EXTRACTION_FAILED: No raw text provided.");
  }

  try {
      const result = await structuredModel.invoke([
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: state.rawText },
      ]);

      console.log('--- VALIDATING SCHEMA ---');
      const resultValidate = invoiceSchema.safeParse(result);
      
      if (!resultValidate.success) {
        console.error("Schema Validation Error:", resultValidate.error.format());
        return { status: 'ERROR' }; // Safely route to error state instead of crashing
      }

      return {
        structuredInvoice: result,
        status: 'VALIDATED',
      };
      
  } catch (error) {
      console.error("Extraction Node Error:", error);
      return { status: 'ERROR' }; 
  }
}