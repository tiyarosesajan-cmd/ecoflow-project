import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

// ── Fallback mock responses (same as mockApi.ts) ──────────────────────
const MOCK_RESPONSES: Record<string, string> = {
    optimized:
        "I see you've just optimized your code! The changes specifically target the AMD Zen 4 architecture by tiling the data to fit perfectly in the 1MB L2 cache, ensuring the CPU feeds your ML pipeline without stalling. Do you want to see how this translates to cloud billing savings?",
    default:
        "Hello! I am EcoBot. Paste your C++ or Python code in the editor, and I'll help you green-ify it for optimal hardware performance!",
};

function getMockReply(appState: string): string {
    return MOCK_RESPONSES[appState] ?? MOCK_RESPONSES.default;
}

// ── System prompt giving EcoBot its personality & context ─────────────
function buildSystemPrompt(appContext: Record<string, unknown>): string {
    return `You are EcoBot, an expert AI assistant embedded in the Ecoflow application — a hardware-aware code optimization tool focused on green computing and energy efficiency.

Your personality:
- Knowledgeable about CPU micro-architecture (especially AMD Zen 4, Intel Alder/Raptor Lake), cache hierarchies, SIMD, memory bandwidth.
- Passionate about sustainability and reducing the carbon footprint of software.
- Concise, friendly, and technical when needed. Use markdown formatting for clarity.

Current user context:
- App state: ${appContext.appState ?? "unknown"}
- Hardware: ${appContext.cpuModel ? `${appContext.cpuModel} (${appContext.cores} cores, TDP ${appContext.tdp}W)` : "not configured yet"}
- Current code snippet (first 500 chars): ${typeof appContext.code === "string" ? (appContext.code as string).slice(0, 500) : "none"}
- Profiling result: ${appContext.profilingClassification ?? "not yet profiled"}
- Optimization status: ${appContext.optimizationClassification ?? "not yet optimized"}

Guidelines:
- If the user asks about their code, reference the snippet and profiling data above.
- If hardware is configured, tailor advice to that specific CPU architecture.
- Always tie performance advice back to energy savings and carbon impact.
- Keep answers under 200 words unless the user asks for detail.`;
}

// ── POST handler ──────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
    try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            console.warn("[EcoBot] GEMINI_API_KEY not set — returning mock response.");
            const body = await request.json().catch(() => ({}));
            return NextResponse.json({
                reply: getMockReply(body?.appContext?.appState ?? "default"),
                fallback: true,
            });
        }

        const body = await request.json();
        const { messages, appContext } = body as {
            messages: { role: "user" | "bot"; content: string }[];
            appContext: Record<string, unknown>;
        };

        if (!messages || !Array.isArray(messages) || messages.length === 0) {
            return NextResponse.json(
                { error: "messages array is required" },
                { status: 400 }
            );
        }

        // Initialise Gemini
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        // Build conversation history for Gemini
        const systemPrompt = buildSystemPrompt(appContext ?? {});

        // Map our messages to Gemini's Content format
        const geminiHistory = messages.slice(0, -1).map((msg) => ({
            role: msg.role === "user" ? ("user" as const) : ("model" as const),
            parts: [{ text: msg.content }],
        }));

        const lastMessage = messages[messages.length - 1];

        const chat = model.startChat({
            history: [
                { role: "user", parts: [{ text: systemPrompt }] },
                {
                    role: "model",
                    parts: [
                        {
                            text: "Understood! I'm EcoBot, ready to help you optimize your code for energy efficiency. How can I help?",
                        },
                    ],
                },
                ...geminiHistory,
            ],
        });

        const result = await chat.sendMessage(lastMessage.content);
        const reply = result.response.text();

        return NextResponse.json({ reply, fallback: false });
    } catch (error: unknown) {
        console.error("[EcoBot] Gemini API error — falling back to mock:", error);

        // Attempt to extract appState for a contextual mock response
        let appState = "default";
        try {
            const body = await request.clone().json();
            appState = body?.appContext?.appState ?? "default";
        } catch {
            // ignore parse errors on the clone
        }

        return NextResponse.json({
            reply: getMockReply(appState),
            fallback: true,
        });
    }
}
