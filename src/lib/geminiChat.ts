import { sendMessageToEcoBot } from "./mockApi";

export interface ChatMessage {
    role: "user" | "bot";
    content: string;
}

export interface AppContext {
    appState: string;
    cpuModel?: string;
    cores?: number;
    tdp?: number;
    code?: string;
    profilingClassification?: string;
    optimizationClassification?: string;
}

interface ChatApiResponse {
    reply: string;
    fallback: boolean;
    error?: string;
}

/**
 * Send a message to EcoBot via the Gemini-backed API route.
 * Falls back to mock data on any failure — the chat never breaks.
 */
export async function sendMessageToGemini(
    messages: ChatMessage[],
    appContext: AppContext
): Promise<{ reply: string; isFallback: boolean }> {
    try {
        const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages, appContext }),
        });

        if (!res.ok) {
            throw new Error(`API responded with status ${res.status}`);
        }

        const data: ChatApiResponse = await res.json();
        return { reply: data.reply, isFallback: data.fallback };
    } catch (error) {
        console.warn("[EcoBot] Failed to reach Gemini API, using mock fallback:", error);

        // Fall back to the local mock
        const mockReply = (await sendMessageToEcoBot(
            messages[messages.length - 1]?.content ?? "",
            appContext.appState
        )) as string;

        return { reply: mockReply, isFallback: true };
    }
}
