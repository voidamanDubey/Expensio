import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { arch } from "os";

// functions to generate a convex upload URL for the clients
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    // Generate a URL that a Client can use to upload a file
    return await ctx.storage.generateUploadUrl();
  },
});

// Store a receipt file and add it to the Database
export const storeReceipt = mutation({
  args: {
    userId: v.string(),
    fileId: v.id("_storage"),
    fileName: v.string(),
    size: v.number(),
    mimeType: v.string(),
  },
  handler: async (ctx, args) => {
    //Save the receipt to the database
    const receiptId = await ctx.db.insert("receipts", {
      userId: args.userId,
      fileName: args.fileName,
      fileId: args.fileId,
      uploadedAt: Date.now(),
      size: args.size,
      mimeType: args.mimeType,
      status: "pending",
      // Initialize Extracted data fields as null
      merchantName: undefined,
      merchantAddress: undefined,
      merchantContact: undefined,
      transactionDate: undefined,
      transactionAmount: undefined,
      currency: undefined,
      items: [],
    });
    return receiptId;
  },
});

// function to get all receipts
export const getReceipts = query({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    // Only return receipts for the authenticated Users
    return await ctx.db
      .query("receipts")
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .order("desc")
      .collect();
  },
});

//function to get a single receipt by ID
export const getReceiptById = query({
  args: {
    id: v.id("receipts"),
  },
  handler: async (ctx, args) => {
    // Get the receipt
    const receipt = await ctx.db.get(args.id);

    //Verify user has access to this receipt
    // if (receipt) {
    //   const identify = await ctx.auth.getUserIdentity();
    //   if (!identify) {
    //     throw new Error("Not Authorized");
    //   }

    //   const userId = identify.subject;
    //   if (receipt.userId !== userId) {
    //     throw new Error("Not Authorized to  access this receipt");
    //   }
    // }
    return receipt;
  },
});

// Generate a URL to Download a receipt file
export const getReceiptDownloadUrl = query({
  args: {
    fieldId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    //Get a temporary URL that can be used to download the file
    return await ctx.storage.getUrl(args.fieldId);
  },
});

//Update the status of the recipt
export const updateReceiptStatus = mutation({
  args: {
    id: v.id("receipts"),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    //Verify user has access to this Receipt
    const receipt = await ctx.db.get(args.id);
    if (!receipt) {
      throw new Error("Receipt not Found ");
    }
    const identify = await ctx.auth.getUserIdentity();
    if (!identify) {
      throw new Error("Not Authenticated");
    }

    const userId = identify.subject;
    if (receipt.userId !== userId) {
      throw new Error("Not authorized to access this receipt ");
    }

    await ctx.db.patch(args.id, {
      status: args.status,
    });
    return false;
  },
});

// Delete Receipt and its file
export const deleteReceipt = mutation({
  args: {
    id: v.id("receipts"),
  },
  handler: async (ctx, args) => {
    const receipt = await ctx.db.get(args.id);
    if (!receipt) {
      throw new Error("Receipt not Found");
    }

    //Delete the file from the storage
    await ctx.storage.delete(receipt.fileId);

    //Delete the receipt from the records
    await ctx.db.delete(args.id);

    return true;
  },
});

//Update the Receipt with the extracted data
export const updateReceiptWithExtractedData = mutation({
  args: {
    id: v.id("receipts"),
    fileDisplayName: v.string(),
    merchantName: v.optional(v.string()),
    merchantAddress: v.optional(v.string()),
    merchantContact: v.optional(v.string()),
    transactionDate: v.optional(v.string()),
    transactionAmount: v.optional(v.string()),
    currency: v.optional(v.string()),
    receiptSummary: v.optional(v.string()),
    items: v.array(
      v.object({
        name: v.string(),
        quantity: v.number(),
        unitPrice: v.number(),
        totalPrice: v.number(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    //verify the receipt exists
    const receipt = await ctx.db.get(args.id);
    if (!receipt) {
      throw new Error("Receipt not found");
    }

    //Update the receipt with the extracted data
    await ctx.db.patch(args.id, {
      fileDisplayName: args.fileDisplayName,
      merchantName: args.merchantName,
      merchantAddress: args.merchantAddress,
      merchantContact: args.merchantContact,
      transactionDate: args.transactionDate,
      transactionAmount: args.transactionAmount,
      currency: args.currency,
      receiptSummary: args.receiptSummary,
      items: args.items,
      status: "processed", // mark as processed now that we have extracted the data
    });
    return {
      userId: receipt.userId,
    };
  },
});
