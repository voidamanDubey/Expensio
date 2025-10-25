export type ReceiptData = {
    merchant?: string;
    amount?: number;
    date?: string;
    items?: Array<{
        name: string;
        quantity: number;
        price: number;
    }>;
    tax?: number;
    total?: number;
    receiptId?: string;
    // ... other fields based on what you're extracting
};

export type StateData = {
    saveToDatabase?: boolean;
    receipt?: ReceiptData;
};