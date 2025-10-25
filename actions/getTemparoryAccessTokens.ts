'use server';

import { currentUser } from "@clerk/nextjs/server";

//Initialize Schematic SDK
import { SchematicClient } from "@schematichq/schematic-typescript-node";

const apiKey = process.env.SCHEMATIC_API_KEY;
const client = new SchematicClient({ apiKey });

// Get a temporary access token
export async function getTemporaryAccessTokens(){
    console.log('Getting Temporary Access Token...');
    const user = await currentUser();

    if(!user){
        console.log('USer Not Found, returning Null');
        return null;
    }
    console.log(`Issuing Temporary Access Token for user: , ${user.id}`);
    const resp = await client.accesstokens.issueTemporaryAccessToken({
        lookup: {            // The lookup will vary depending on how you have configured your company keys
            id: user.id,
            resourceType: "company", 
        }, 
  });

    console.log(
        "Token Response Received:",
        resp.data ? "Token received ": "No Token in Response",
    );
    return resp.data?.token;
}