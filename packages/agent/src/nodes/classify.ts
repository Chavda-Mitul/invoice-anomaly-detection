import { ChatGroq } from '@langchain/groq';
import { z } from 'zod';
import type { InvoiceState } from '../lib/state';

// 1. Define the exact JSON structure you want back
const classificationSchema = z.object({
  isInvoice: z.boolean().describe("True ONLY if the document is an invoice, receipt, or bill requesting payment."),
  reason: z.string().describe("A short, 1-sentence explanation of why it is or isn't an invoice.")
});

// 2. Initialize the model
const classifierModel = new ChatGroq({
  apiKey: process.env.GROQ_API_KEY,
  model: 'llama-3.3-70b-versatile',
  temperature: 0.1,
});

// 3. Bind the schema to the model to force JSON output
const structuredClassifier = classifierModel.withStructuredOutput(classificationSchema, {
  name: "document_classification"
});

const SYSTEM_PROMPT = `You are a strict document classification engine.
Your only job is to determine if the provided text represents a valid financial transaction document that needs processing.

VALID DOCUMENTS (Return isInvoice: true):
- Invoices (Requests for payment)
- Receipts (Proof of payment, e.g., SaaS subscriptions, retail receipts, rideshares)
- Cash Memos / Bills of Supply
- E-commerce order summaries with line items and prices

INVALID DOCUMENTS (Return isInvoice: false):
- Bank statements or Credit Card statements
- Business contracts or NDAs
- Marketing flyers or menus
- Resumes or personal letters`;

export async function classifyNode(state: InvoiceState): Promise<Partial<InvoiceState>> {
  console.log('--- CLASSIFYING DOCUMENT ---');
  
  if (!state.rawText) {
      throw new Error("No text provided to classify.");
  }

  const userMessage = `Document Text:
  <document>
  ${state.rawText}
  </document>`;

  try {
    // The LLM will now guarantee a response matching your Zod schema
    const result = await structuredClassifier.invoke([
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userMessage },
    ]);

    if (result.isInvoice) {
      console.log(`--- CLASSIFY: PASS (${result.reason}) ---`);
      return { status: 'VALIDATING' };
    } else {
      console.log(`--- CLASSIFY: REJECT — ${result.reason} ---`);
      // Update state to rejected instead of throwing an unhandled error
      return { status: 'REJECTED_NOT_INVOICE' }; 
    }

  } catch (error) {
    console.error("Classification parsing failed:", error);
    // Graceful fallback if the LLM completely fails
    return { status: 'ERROR' };
  }
}