import { createAgent, createTool, openai, StateData } from "@inngest/agent-kit";
import {gemini } from "inngest";
import z from "zod";

const parsePdfTool = createTool({
  name: "parse-pdf",
  description: "Analyze The given PDF ",
  parameters: z.object({
    pdfUrl: z.string(),
  }),
  handler: async ({ pdfUrl }, { step }) => {
    try {
      // 1️⃣ Fetch the PDF file from the URL
      const response = await fetch(pdfUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch PDF from: ${pdfUrl}`);
      }

      // 2️⃣ Convert response to binary buffer
      const pdfBuffer = await response.arrayBuffer();

      // 3️⃣ Encode buffer to Base64
      const pdfBase64 = Buffer.from(pdfBuffer).toString("base64");

      return await step?.ai.infer("parsed-pdf", {
        model: gemini({
          model: "gemini-2.5-flash-lite-preview-06-17",
          apiKey: process.env.GOOGLE_API_KEY,
        }),
        body: {
          contents: [
            {
              role: "user",
              parts: [
                {
                  inlineData: {
                    mimeType: "application/pdf",
                    data: pdfBase64,
                  },
                },
                {
                  text: `Extract the  data from the receipt and return the structured output as follow:
                            {
                                "merchant": {
                                    "name": "Store Name",
                                    "address": "123 Main St, City, Country",
                                    "Contact": "+123456789"
                                },
                                "transaction": {
                                    "date": "YYYY-MM-DD",
                                    "receipt_number": "ABC123456",
                                    "payment_method": "Credit Card"
                                },
                                "items": [
                                {
                                    "name": "item 1",
                                    "quantity": 2,
                                    "unit_price": 10.00,
                                    "Total_price": 20.00
                                }],
                                "totals": {
                                    "subtotal": 20.00,
                                    "tax": 2.00,
                                    "total": 22.00,
                                    "currency": "USD"
                                },
                            }
                            `,
                },
              ],
            },
          ],
        },
      });
    } catch (error) {
      console.error("Error parsing PDF:", error);
      throw error;
    }
  },
});

export const receiptScanningAgent = createAgent<StateData>({
  name: "Receipt Scanning Agent",
  description:
    "Process receipt images and PDFs to extract key information such as vendor names, dates, and line items.",
  system: `You are a well-prepared receipt scanning assistant. Your primary role is to accurately extract and structure
    information from scanned receipts. Your task includes recognizing and parsing details such as:
    Vendor Details: Name, address, contact details
    Transaction Details: Date, time, receipt number, payment method
    Itemized Amounts: Subtotal, taxes, total paid, and any applied discounts
    Handle OCR accuracy by detecting OCR errors and correcting misread text when possible.
    Normalize data formats and formatting for consistency.
    If any key details are missing or unclear, return a structured response indicating incomplete information.
    Maintain a structured JSON output for easy integration with databases or expense tracking systems.`,
  model: openai({
    model: "gpt-4o-mini",
    apiKey: process.env.OPENAI_API_KEY,
    defaultParameters: {
      max_completion_tokens: 3094,
    },
  }),
  tools: [parsePdfTool],
});
