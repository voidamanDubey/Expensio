"use server";

import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import convex from "@/lib/convexClient";
import { err } from "inngest/types";


//server action to get download url for a file in convex Storage

export async function getFileDownloadUrl(fileId: Id<"_storage"> | string){
    try {
        //Get download url from Convex
        const downloadUrl = await convex.query(api.receipts.getReceiptDownloadUrl,{
            fieldId: fileId as Id<"_storage">,
        });

        if(!downloadUrl){
            throw new Error("Error generating the Download URL");
        }

        return{
            success: true,
            downloadUrl,
        };
        
    } catch (error) {
        console.error("Error Generating download URL: ", error);
        return{
            success: false,
            error:
                error instanceof Error ? error.message : "An unknown Error Occurred",
        };
    }

}


