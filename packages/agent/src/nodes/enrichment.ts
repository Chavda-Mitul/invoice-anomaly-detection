import { createReactAgent } from '@langchain/langgraph/prebuilt';
import { TavilySearch } from '@langchain/tavily';
import { ChatGroq } from '@langchain/groq';
import { groqModel } from '../lib/model';
import { riskProfileSchema } from '../lib/schema';
import type { InvoiceState } from '../lib/state';

// Always use Groq for tool-calling — Gemini has a CJS interop issue with the
// @langchain/core UUID export that breaks tool call ID generation.
const agentLlm = new ChatGroq({
  apiKey: process.env.GROQ_API_KEY,
  model: 'llama-3.3-70b-versatile',
  temperature: 0.4,
});

// FIX 1 & 3: Anti-Paranoia Prompt and Explicit Price Targeting
const SYSTEM_PROMPT = `You are a forensic accounting investigator. Use the web search tool to verify the specific line items and vendor provided.

1. VENDOR LEGITIMACY: Is this a real business? (Note: Do not penalize massive, legitimate corporations just because scammers use their name in phishing texts. Only flag if the company ITSELF is fraudulent).
2. PRICE VERIFICATION: You MUST find the standard market rate or MSRP for the specific items requested.
3. INVOICE CONTEXT: Does this vendor actually sell these items?

Search as many times as you need to confidently answer all three questions. Include the specific market prices you find in your final summary.`;

// Lazy — created on first call so dotenv has already loaded TAVILY_API_KEY
let _agent: ReturnType<typeof createReactAgent> | null = null;
function getAgent() {
  if (!_agent) {
    const searchTool = new TavilySearch({
      maxResults: 5,
      tavilyApiKey: process.env.TAVILY_API_KEY,
    });
    _agent = createReactAgent({ llm: agentLlm, tools: [searchTool], stateModifier: SYSTEM_PROMPT });
  }
  return _agent;
}

const synthesisModel = groqModel.withStructuredOutput(riskProfileSchema);

const TRUST_THRESHOLD = 70;

export default async function enrichmentNode(state: InvoiceState): Promise<Partial<InvoiceState>> {
  console.log('--- ENRICHING VENDOR VIA REACT AGENT ---');
  const invoice = state.structuredInvoice;

  // Never silently pass a null invoice to finalize
  if (!invoice) {
    throw new Error('ENRICHMENT_FAILED: structuredInvoice is null');
  }

  // Safety Catch: If there are no items to research, skip the agent entirely
  if (!state.searchableItems || state.searchableItems.length === 0) {
    console.log('--- NO ITEMS NEED ENRICHMENT, BYPASSING ---');
    return { status: 'AUTO_APPROVED' }; 
  }

  // Only research PRODUCT items — fees and services don't need market price verification
  const productItems = state.searchableItems.filter(i => i.category === 'PRODUCT');
  const itemsToResearch = productItems
    .map(i => `- ${i.productName} (Invoice Price: ${i.unitPrice} ${invoice.currency})`)
    .join('\n');

  const researchBrief = `
Invoice to verify:
- Vendor: ${invoice.vendorName}
- Address: ${invoice.vendorAddress ?? 'not provided'}
- Invoice #: ${invoice.invoiceNumber}
- Date: ${invoice.invoiceDate}
- Total: ${invoice.currency} ${invoice.totalAmount}

Please verify the vendor AND find the market rates for these SPECIFIC items. Ignore any items not on this list:
${itemsToResearch}
  `.trim();

  const agentResult = await getAgent().invoke({
    messages: [{ role: 'user', content: researchBrief }],
  });

  // Log each Tavily search the agent performed
  for (const msg of agentResult.messages) {
    const toolCalls = (msg as any).tool_calls;
    if (toolCalls?.length > 0) {
      for (const call of toolCalls) {
        console.log(`--- TAVILY SEARCHING: ${call.args?.query} ---`);
      }
    }
  }

  const lastMessage = agentResult.messages[agentResult.messages.length - 1];
  const findings = typeof lastMessage.content === 'string'
    ? lastMessage.content
    : JSON.stringify(lastMessage.content);

  const itemList = productItems
    .map((i) => `- ${i.productName} (invoice price: ${i.unitPrice ?? 'unknown'})`)
    .join('\n');

  const vendorRiskProfile = await synthesisModel.invoke([
    {
      role: 'system',
      content: `Based on these research findings, produce a structured risk profile.
trustScore: 0 = definite fraud, 100 = fully verified.

For the verifiedPrices array, provide one entry per item listed below using the market rates found in the research:
${itemList}

Rules for each item:
- Set marketPrice to the verified market rate per unit you found. Omit if no price data was found.
- Set priceVerified to true if: (a) the item is a real product AND (b) the invoice price is within a reasonable range of market rates (within ~20%). For NEW items with no prior history, priceVerified should be true as long as the product is legitimate and a market price was found — do not penalize a product simply for being new.`,
    },
    { role: 'user', content: findings },
  ]);

  console.log(`--- RISK PROFILE: trustScore ${vendorRiskProfile.trustScore}, redFlags [${vendorRiskProfile.redFlags.join(', ')}] ---`);

  const hasRedFlags = vendorRiskProfile.redFlags.length > 0;
  const status = vendorRiskProfile.trustScore >= TRUST_THRESHOLD && !hasRedFlags
    ? 'AUTO_APPROVED'
    : 'NEEDS_HUMAN_REVIEW';

  console.log(`--- ROUTING TO: ${status === 'AUTO_APPROVED' ? 'AUTO APPROVE' : 'HUMAN CHECKPOINT'} ---`);

  return { vendorRiskProfile, status };
}