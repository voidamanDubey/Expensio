import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import convex from "@/lib/convexClient";
import { client } from "@/lib/schematic";
import { createAgent, openai, createTool, StateData } from "@inngest/agent-kit";
import { z } from "zod";

const saveToDatabaseTool = createTool({
  name: "Save-to-database",
  description: "Saves the given data to the convex database.",
  parameters: z.object({
    fileDisplayName: z
      .string()
      .describe(
        "The readable display name of the recipt to show in the UI. If the file name is human readable use this to give more readable name.",
      ),
    receiptId: z.string().describe("The ID of the receipt to update"),
    merchantName: z.string(),
    merchantAddress: z.string(),
    merchantContact: z.string(),
    transactionDate: z.string(),
    transactionAmount: z
      .string()
      .describe(
        "The total amount of transaction, summing all the items on the recipt.",
      ),
    receiptSummary: z
      .string()
      .describe(
        "A Summary of receipt, including the merchant name, address, contact, transaction date, transaction amount and currency. Include a human readable summary of the receipt. Mention both invoice number and receipt number if both are present. Include some key details about the items on the receipt, this is a special featured summary so it should include some key details about the items on the receipt with some context.",
      ),
    currency: z.string(),
    items: z.array(
      z
        .object({
          name: z.string(),
          quantity: z.number(),
          unitPrice: z.number(),
          totalPrice: z.number(),
        })
        .describe(
          "An Array of items on the receipt with their name, quantity, unit price and total price of each item.",
        ),
    ),
  }),
  handler: async (params, context) => {
    const {
      fileDisplayName,
      receiptId,
      merchantName,
      merchantAddress,
      merchantContact,
      transactionDate,
      transactionAmount,
      receiptSummary,
      currency,
      items,
    } = params;

    const result = await context.step?.run(
      "save-receipt-to-database",
      async () => {
        try {
          // call the convex mutation to update the receipt with extracted data
          const { userId } = await convex.mutation(
            api.receipts.updateReceiptWithExtractedData,
            {
              id: receiptId as Id<"receipts">,
              fileDisplayName,
              merchantName,
              merchantAddress,
              merchantContact,
              transactionDate,
              transactionAmount,
              receiptSummary,
              currency,
              items,
            },
          );

          //Track event in Schematic
          await client.track({
            event: "scan",
            company: {
              id: userId,
            },
          });

          return {
            addedToDb: "Success",
            receiptId,
            fileDisplayName,
            merchantName,
            merchantAddress,
            merchantContact,
            transactionDate,
            transactionAmount,
            receiptSummary,
            currency,
            items,
          };
        } catch (error) {
          return {
            addedToDb: "Failed",
            error: error instanceof Error ? error.message : "Unknown error",
          };
        }
      },
    );

    if (result?.addedToDb === "Success") {
      // Only Set KV values if the operation was successful
      const state = context.network?.state as StateData;
      state.saveToDatabase = true;
      state.receipt = receiptId;
    }
    return result;
  },
});

export const databaseAgent = createAgent<StateData>({
  name: "Database Agent",
  description:
    "Responsible for saving key information regarding recipts and saving it to convex database.",
  system:
    "Your are a helpful assistant that takes key information regarding recipts and saving it to convex database.",
  model: openai({
    model: "gpt-4o-mini",
    apiKey: process.env.OPENAI_API_KEY,
    defaultParameters: {
      max_completion_tokens: 1000,
    },
  }),
  tools: [saveToDatabaseTool],
});
