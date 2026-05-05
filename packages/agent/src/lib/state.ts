import { Annotation } from '@langchain/langgraph';
import type { StructuredInvoice, SearchableItem, VendorRiskProfile } from './schema';

export const InvoiceStateAnnotation = Annotation.Root({
  filePath: Annotation<string>(),
  rawText: Annotation<string>(),
  structuredInvoice: Annotation<StructuredInvoice | null>(),
  searchableItems: Annotation<SearchableItem[]>(),
  vendorRiskProfile: Annotation<VendorRiskProfile | null>(),
  decision: Annotation<string | null>(),
  finalized: Annotation<boolean>(),
  status: Annotation<string>(),
});

export type InvoiceState = typeof InvoiceStateAnnotation.State;
