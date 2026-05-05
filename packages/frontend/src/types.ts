export interface LineItem {
  description: string;
  quantity: number | null;
  unitPrice: number | null;
  amount: number;
}

export interface ParsedInvoice {
  vendorName: string;
  vendorAddress: string | null;
  invoiceNumber: string;
  invoiceDate: string | null;
  dueDate: string | null;
  currency: string;
  subtotal: number | null;
  taxAmount: number | null;
  totalAmount: number;
  lineItems: LineItem[];
  notes: string | null;
}

export interface VendorRiskProfile {
  trustScore: number;
  vendorVerified: boolean;
  redFlags: string[];
  pricingAnomalies: string[];
  summary: string;
}

export interface Invoice {
  id?: string;
  filename?: string;
  uploadDate?: Date;
  status: string;
  decision?: string | null;
  finalized?: boolean;
  parsedData?: ParsedInvoice;
  vendorRiskProfile?: VendorRiskProfile;
  searchableItems?: any[];
}
