import { SearchableItem } from '../lib/schema';
import type { InvoiceState } from '../lib/state';

export async function validateMathNode(state:InvoiceState) {
    const invoiceData = state.structuredInvoice;

    if(!invoiceData){
        return {state: 'DATA_NOT_FOUND'}
    }

    const subTotal = invoiceData?.subtotal;
    const totalAmount = invoiceData.totalAmount;
    const taxAmount = invoiceData.taxAmount;
    
    const calculatedSubTotal = invoiceData.lineItems.reduce((sum, item) => sum + item.amount,0); 
    const isSubTotalIsCorrect = totalAmount &&  Math.abs(calculatedSubTotal - totalAmount) < 0.1;
    
    if(!isSubTotalIsCorrect){
        return {state: 'INVALID_MATH'};
    }

    if (!invoiceData) return { searchableItems: [] };

    const searchableItems: SearchableItem[] = invoiceData.lineItems
        .filter((item) => item.category === 'PRODUCT')
        .map((item) => ({
            productName: item.description,
            cleanedName: item.cleanedName,
            category: item.category,
            quantity: item.quantity ?? null,
            unitPrice: item.unitPrice ?? null,
            purchaseDate: invoiceData.invoiceDate ?? null,
            vendor: invoiceData.vendorName,
            vendorLocation: invoiceData.vendorAddress ?? null,
        }));

    console.log(searchableItems);

    return {state: 'VALID_MATH', searchableItems:searchableItems};
}