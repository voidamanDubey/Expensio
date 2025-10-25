import inngest from "@/inngest/client";
import { gemini, anthropic, openai, createNetwork, getDefaultRoutingAgent } from "@inngest/agent-kit";
import { createServer } from "@inngest/agent-kit/server";
import Events from "@/constants";
import { StateData } from "@/types/index";
import { databaseAgent } from "./agents/databaseAgent";
import { receiptScanningAgent } from "./agents/receiptScanningAgent";

const agentNetwork = createNetwork<StateData>({
    name: "Agent Team",
    agents: [ databaseAgent, receiptScanningAgent],
    defaultModel: gemini({
    model: "gemini-2.5-flash-lite-preview-06-17",
    apiKey: process.env.GOOGLE_API_KEY,
}),
    // defaultModel: anthropic({
    //     model: "claude-3-5-sonnet-latest",
    //     defaultParameters: {
    //         max_tokens: 1000,
    //     },
    // }),

    defaultRouter: ({ network }) => {
        const state = network.state as StateData;
        const saveToDatabase = state.saveToDatabase;

        if (saveToDatabase !== undefined ) {
            // Terminat the agent process if the data has been saved to the database
            return undefined;
        }

        return getDefaultRoutingAgent();
    },
}); 



export const server = createServer({
    agents: [receiptScanningAgent, databaseAgent],
    networks: [agentNetwork],
});

export const extractAndSavePDF = inngest.createFunction(
    { id: "Extract PDF and Save to Database" },
    { event: Events.EXTRACT_DATA_FROM_AND_PDF_SAVE_TO_DATABASE},
    async ({ event }) =>{
        const result = await agentNetwork.run(
            `Extract the key data from this PDF: ${ event.data.url }. Once the data is Extracted, save it to the database using the 
            receiptId: ${ event.data.receiptId }. Once the data is successfully saved to the database you can terminate the agent process.`,
        )
        const state = result.state as StateData;
        return state.receipt;
    },
);

