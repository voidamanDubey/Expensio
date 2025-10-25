"use client";

import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useSchematic, useSchematicFlag } from "@schematichq/schematic-react";
import { useQuery } from "convex/react";
import {
  ChevronLeftIcon,
  FileText,
  Lightbulb,
  Lock,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getFileDownloadUrl } from "@/actions/getFileDownloadUrl";
import { deleteReceipt } from "@/actions/deleteReceipt";

function Receipt() {
  const params = useParams<{ id: string }>();
  const [receiptId, setReceiptId] = useState<Id<"receipts"> | null>(null);
  const router = useRouter();
  const isSummariesEnabled = useSchematicFlag("summary");
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoadingDownload, setIsLoadingDownloading] = useState(false);

  // Fetch the Receipt details
  const receipt = useQuery(
    api.receipts.getReceiptById,
    receiptId ? { id: receiptId } : "skip",
  );

  //Function to handle downloading the pdf using server action
  const handleDownload = async () => {
    if (!receipt || !receipt.fileId) return;
    try {
      setIsLoadingDownloading(true);
      // call the server action to get the download url
      const result = await getFileDownloadUrl(receipt.fileId);

      if(!result.success){
        throw new Error(result.error);    
      } 

      //Create a temporary link to download the file  
      const link = document.createElement("a");
      if(result.downloadUrl){
        link.href = result.downloadUrl;
        link.download = receipt.fileName || "receipt.pdf";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        throw new Error("Download URL not found");
      }
      } 
      catch (error) {
        console.error("Error downloading file:", error);
        alert("Failed to download file. Please try again later.");
    }
    finally{
      setIsLoadingDownloading(false);
    }
  };
  
  // Function to handle delete receipt using server action
  const handleDeleteReceipt = async () => {
    if (!receiptId) return;

    if(
      window.confirm("Are you sure you want to delete this receipt? This action cannot be undone.")
    )
    try {
      setIsDeleting(true);

      // call the server action to delete the receipt
      const result = await deleteReceipt(receiptId);
      if(!result.success){
        console.error(result.error);
        alert("Failed to delete receipt. Please try again later.");
        setIsDeleting(false);
      }
      router.push("/receipts");

    } catch (error) {
        console.error("Error deleting receipt:", error);
    }
  }
  

  // File Download Url
  const fileId = receipt?.fileId;
  const downloadUrl = useQuery(
    api.receipts.getReceiptDownloadUrl,
    fileId ? { fieldId: fileId } : "skip",
  );

  // Convert the URL string ID into Convex ID
  useEffect(() => {
    try {
      const id = params.id as Id<"receipts">;
      setReceiptId(id);
    } catch (error) {
      console.error("Invalid receipt ID:", error);
      router.push("/");
    }
  }, [params.id, router]);

  // Loading State
  if (receipt === undefined) {
    return (
      <div className="container mx-auto py-10 px-4">
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2"></div>
        </div>
      </div>
    );
  }

  if (receipt === null) {
    return (
      <div className="container mx-auto py-10 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h1 className="text-2xl font-semibold mb-4">Receipt Not Found</h1>
          <p className="mb-6">
            The receipt you&apos;re looking for doesn&apos;t exist or has been
            removed.
          </p>
          <Link
            href="/"
            className="px-6 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  // Format upload date
  const uploadDate = new Date(receipt.uploadedAt).toLocaleString();

  // Check if receipt has extracted data
  const hasExtractedData = !!(
    receipt.merchantName ||
    receipt.transactionDate ||
    receipt.transactionAmount
  );

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <nav className="mb-6">
          <Link
            href="/receipts"
            className="text-blue-500 hover:underline flex items-center"
          >
            <ChevronLeftIcon className="ml-1 h-4 w-4" />
            Back to Receipts
          </Link>
        </nav>

        <div className="bg-white shadow-md rounded-lg overflow-hidden mb-6">
          <div className="p-6">
            {/* Header Section */}
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-gray-900 truncate">
                {receipt.fileDisplayName || receipt.fileName}
              </h1>
              <div className="flex items-center">
                {receipt.status === "pending" && (
                  <div className="mr-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-800"></div>
                  </div>
                )}
                <span
                  className={`px-3 py-1 rounded-full text-sm ${
                    receipt.status === "pending"
                      ? "bg-yellow-100 text-yellow-800"
                      : receipt.status === "processed"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                  }`}
                >
                  {receipt.status.charAt(0).toUpperCase() +
                    receipt.status.slice(1)}
                </span>
              </div>
            </div>

            {/* File Info + Download */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-sm font-medium text-gray-500">
                  File Information
                </h3>
                <div className="mt-2 bg-gray-50 p-4 rounded-lg">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Uploaded</p>
                      <p className="font-medium">{uploadDate}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Size</p>
                      <p className="font-medium">
                        {formatFileSize(receipt.size)}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">Type</p>
                      <p className="font-medium">{receipt.mimeType}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">ID</p>
                      <p className="font-medium truncate" title={receipt._id}>
                        {receipt._id.slice(0, 10)}...
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center p-8 bg-gray-50 rounded-lg">
                <div className="text-center">
                  <FileText className="mx-auto h-16 w-16 text-gray-500" />
                  <p className="mt-4 text-sm text-gray-500">PDF Preview</p>
                  {downloadUrl && (
                    <a
                      href={downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 px-4 py-2 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 inline-block"
                    >
                      View PDF
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Extracted Data Section */}
            {hasExtractedData && (
              <div className="mt-8">
                <h3 className="text-lg font-semibold mb-4">Receipt Details</h3>

                {/* Merchant + Transaction */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Merchant details */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-700 mb-3">
                      Merchant Details
                    </h4>
                    <div className="space-y-2">
                      {receipt.merchantName && (
                        <div>
                          <p className="text-gray-500 text-sm">Name</p>
                          <p className="font-medium">{receipt.merchantName}</p>
                        </div>
                      )}
                      {receipt.merchantAddress && (
                        <div>
                          <p className="text-gray-500 text-sm">Address</p>
                          <p className="font-medium">
                            {receipt.merchantAddress}
                          </p>
                        </div>
                      )}
                      {receipt.merchantContact && (
                        <div>
                          <p className="text-gray-500 text-sm">Contact</p>
                          <p className="font-medium">
                            {receipt.merchantContact}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Transaction details */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-700 mb-3">
                      Transaction Details
                    </h4>
                    <div className="space-y-2">
                      {receipt.transactionDate && (
                        <div>
                          <p className="text-gray-500 text-sm">Date</p>
                          <p className="font-medium">
                            {receipt.transactionDate}
                          </p>
                        </div>
                      )}
                      {receipt.transactionAmount && (
                        <div>
                          <p className="text-gray-500 text-sm">Amount</p>
                          <p className="font-medium">
                            {receipt.transactionAmount} {receipt.currency || ""}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Receipt Summary */}
                {receipt.receiptSummary && (
                  <>
                    {isSummariesEnabled ? (
                      <div className="mt-6 bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-100 shadow-sm">
                        <div className="flex items-center mb-4">
                          <h4 className="font-semibold text-blue-700">
                            AI Summary
                          </h4>
                          <div className="ml-2 flex">
                            <Sparkles className="h-3.5 w-3.5 text-yellow-500" />
                            <Sparkles className="h-3 w-3 text-yellow-400 -ml-1" />
                          </div>
                        </div>
                        <div className="bg-white bg-opacity-60 rounded-lg p-4 border border-blue-100">
                          <p className="text-sm whitespace-pre-line leading-relaxed text-gray-700">
                            {receipt.receiptSummary}
                          </p>
                        </div>
                        <div className="mt-3 text-xs text-blue-600 italic flex items-center">
                          <Lightbulb className="h-3 w-3 mr-1" />
                          <span>
                            AI Generated Summary based on Receipt Data
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-6 bg-gray-100 p-6 rounded-lg border border-gray-200 shadow-sm">
                        <div className="flex items-center justify-center mb-4">
                          <div className="flex items-center">
                            <h4 className="font-semibold text-gray-500">
                              AI Summary
                            </h4>
                            <div className="flex ml-2">
                              <Sparkles className="h-3.5 w-3.5 text-gray-400" />
                              <Sparkles className="h-3 w-3 text-gray-300 -ml-1" />
                            </div>
                          </div>
                          <Lock className="h-4 w-4 text-gray-500 ml-2" />
                        </div>
                        <div className="bg-white bg-opacity-50 rounded-lg p-4 border border-gray-200 flex flex-col items-center justify-center">
                          <Link
                            href="/manage-plans"
                            className="text-center py-4"
                          >
                            <Lock className="h-8 w-8 text-gray-400 mb-3 mx-auto" />
                            <p className="text-sm text-gray-500 mb-2">
                              AI Summary is a Pro Level Feature
                            </p>
                            <button className="mt-2 px-4 py-1.5 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 inline-block hover:cursor-pointer">
                              Upgrade to Unlock
                            </button>
                          </Link>
                        </div>
                        <div className="mt-3 text-xs text-gray-400 italic flex items-center">
                          <Lightbulb className="h-3 w-3 mr-1" />
                          <span>
                            Get AI powered insights from your Receipts
                          </span>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Items Section */}
            {receipt.items && receipt.items.length > 0 && (
              <div className="mt-6">
                <h4 className="font-medium text-gray-700 mb-3">
                  Items ({receipt.items.length})
                </h4>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead>Unit Price</TableHead>
                        <TableHead>Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {receipt.items.map((item, index) => (
                        <TableRow key={index}>
                          <TableCell className="font-medium">
                            {item.name}
                          </TableCell>
                          <TableCell>{item.quantity}</TableCell>
                          <TableCell>
                            {formatCurrency(
                              item.unitPrice,
                              receipt.currency ?? "USD",
                            )}
                          </TableCell>
                          <TableCell>
                            {formatCurrency(
                              item.totalPrice,
                              receipt.currency ?? "USD",
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                    <TableFooter>
                      <TableRow>
                        <TableCell colSpan={3} className="text-right">
                          Total
                        </TableCell>
                        <TableCell className="font-medium">
                          {formatCurrency(
                            receipt.items.reduce(
                              (sum, item) => sum + item.totalPrice,
                              0,
                            ),
                            receipt.currency ?? "USD",
                          )}
                        </TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>
              </div>
            )}

            {/* Actions Sectio */}
            <div className="mt-8 border-t pt-6">
              <h3 className="text-sm font-medium text-gray-500 mb-4">Actions</h3>
              <div className="flex flex-wrap gap-3">
                <button className={`px-4 py-2 bg-white border border-gray-300 rounded text-sm text-gray-700 ${
                  isLoadingDownload ? "opacity-50 cursor-not-allowed"
                  : "hover:bg-gray-50"
                }`}
                onClick={handleDownload}
                disabled={isLoadingDownload || !fileId}
                >
                  {isLoadingDownload ? "Downloading..." : "Download PDF" }
                </button>
                <button className={`px-4 py-2 rounded text-sm ${
                  isDeleting ?
                   "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                   : "bg-red-50 border border-red-200 text-red-600 hover:bg-red-100"
                }`}
                onClick={handleDeleteReceipt}
                disabled={isDeleting}>
                  {isDeleting ? "Deleting..." : "Delete Receipt" }
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Receipt;

//Helper Function to format file size
function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

//Helper Function to currency
function formatCurrency(amount: number, currency: string): string {
  return `${amount.toFixed(2)}${currency ? ` ${currency}` : ""}`;
}
