import { z } from 'zod';

const lineItemSchema = z.object({
  description: z.string().describe('Exact text as it appears on the invoice'),
  cleanedName: z.string().describe('Brand + model/product name only — strip all marketing adjectives, feature lists, pipe-separated specs, and SKU codes'),
  category: z.enum(['PRODUCT', 'SERVICE', 'SYSTEM_FEE']).describe('PRODUCT=physical/digital good, SERVICE=labor/subscription, SYSTEM_FEE=shipping/tax/platform fee'),
  quantity: z.number().optional(),
  unitPrice: z.number().optional(),
  amount: z.number(),
});

export const invoiceSchema = z.object({
  vendorName: z.string(),
  vendorAddress: z.string().optional(),
  invoiceNumber: z.string(),
  invoiceDate: z.string().optional(),
  dueDate: z.string().optional(),
  currency: z.string(),
  subtotal: z.number().optional(),
  taxAmount: z.number().optional(),
  totalAmount: z.number(),
  lineItems: z.array(lineItemSchema),
  notes: z.string().optional(),
});

export type StructuredInvoice = z.infer<typeof invoiceSchema>;

export type SearchableItem = {
  productName: string;   // original description — stable DB key
  cleanedName: string;   // LLM-stripped name — used only for web searches
  category: 'PRODUCT' | 'SERVICE' | 'SYSTEM_FEE';
  quantity: number | null;
  unitPrice: number | null;
  purchaseDate: string | null;
  vendor: string;
  vendorLocation: string | null;
  verificationStatus?: 'NEW_PRODUCT' | 'PRICE_MISMATCH' | 'INTERNAL_VALIDATED';
  lastKnownPrice?: number | null;
};

export const verifiedPriceSchema = z.object({
  productName: z.string().describe('Product name exactly as it appears in the invoice'),
  marketPrice: z.number().optional().describe('Verified market price per unit from research, omitted if not determinable'),
  priceVerified: z.boolean().describe('True if the invoice price is consistent with market rates found'),
});

export const riskProfileSchema = z.object({
  trustScore: z.number().min(0).max(100).describe('0 = definite fraud, 100 = fully verified'),
  vendorVerified: z.boolean(),
  redFlags: z.array(z.string()),
  pricingAnomalies: z.array(z.string()),
  verifiedPrices: z.array(verifiedPriceSchema).describe('Per-item price verification results from market research'),
  summary: z.string(),
});

export type VendorRiskProfile = z.infer<typeof riskProfileSchema>;
