"use server";

import { api } from "@/convex/_generated/api";
import convex from "@/lib/convexClient";
import { currentUser } from "@clerk/nextjs/server";
import { getFileDownloadUrl } from "./getFileDownloadUrl";
import inngest from "@/inngest/client";
import Events from "@/constants";

// Server Action to upload the Pdf Files to convex Storage
export async function uploadPDF(formData: FormData) {
  const user = await currentUser();

  if (!user) {
    return { success: false, error: "Not Authenticated" };
  }

  try {
    // Get the file from the formData
    const file = formData.get("file") as File;

    if (!file) {
      return { success: false, error: "please upload a file first" };
    }

    //Validate file type
    if (
      !file.type.includes("pdf") &&
      !file.type.toLowerCase().endsWith(".pdf")
    ) {
      return { success: false, error: "Only PDF's are Allowed !" };
    }

    //Get upload URL from Convex
    const uploadUrl = await convex.mutation(api.receipts.generateUploadUrl, {});

    //Convert file to arrayBuffer to fetch api
    const arrayBuffer = await file.arrayBuffer();

    //Upload the file to convex storage
    const uploadResponse = await fetch (uploadUrl,{
        method: "POST",
        headers:{
            "Content-Type": file.type,
        },
        body: new Uint8Array(arrayBuffer),
    });

    if(!uploadResponse.ok){
        throw new Error(`Failed to upload file: ${uploadResponse.statusText}`);
  }


  //Get storage ID from the Response
  const { storageId } = await uploadResponse.json();

  //Add receipt to the Database
  const receiptId = await convex.mutation(api.receipts.storeReceipt, {
    userId: user.id,
    fileId: storageId,
    fileName: file.name,
    size: file.size,
    mimeType: file.type,
  });

  //Generate the file URL
  const fileUrl = await getFileDownloadUrl(storageId);

  //Trigger inngest Agent flow..
  await inngest.send({
    name: Events.EXTRACT_DATA_FROM_AND_PDF_SAVE_TO_DATABASE,
    data: {
      url: fileUrl.downloadUrl,
      receiptId,
    },
  });

  return {
    success: true,
    data: {
        receiptId,
        fileName: file.name 
    }
  }

  } catch (error) {
    console.error("Server Action Upload Error: ", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "An unknow Error occurred",
    };
  }
}
