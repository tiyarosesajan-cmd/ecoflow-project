/**
 * Ecoflow API layer
 * Tries the Python FastAPI backend first, falls back to mock data seamlessly.
 */

const BACKEND_URL = "http://localhost:8000";

// ── Helper: fetch with timeout + fallback ────────────────────────────
async function fetchBackend<T>(
    path: string,
    body: unknown,
    fallback: T,
    timeoutMs = 30000
): Promise<{ data: T; isLive: boolean }> {
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);

        const res = await fetch(`${BACKEND_URL}${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: controller.signal,
        });
        clearTimeout(timer);

        if (!res.ok) throw new Error(`Backend responded ${res.status}`);
        const data = (await res.json()) as T;
        return { data, isLive: true };
    } catch (err) {
        console.warn(`[EcoFlow] Backend unavailable at ${path}, using mock:`, err);
        return { data: fallback, isLive: false };
    }
}

// ── Hardware Detection ────────────────────────────────────────────────
export const detectHardware = async () => {
    const mockResult = {
        cpuModel: "AMD Ryzen 9 7950X",
        cores: 16,
        tdp: 170,
    };

    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);

        const res = await fetch(`${BACKEND_URL}/hardware`, {
            signal: controller.signal,
        });
        clearTimeout(timer);

        if (!res.ok) throw new Error(`Backend responded ${res.status}`);
        return await res.json();
    } catch (err) {
        console.warn("[EcoFlow] Hardware detection failed, using mock:", err);
        return mockResult;
    }
};

// ── Profile Code ──────────────────────────────────────────────────────
export const fetchInitialProfile = async (code: string) => {
    const mockResult = {
        time: 45.2,
        classification: "Class B: L2 Cache Thrashing",
    };

    // Try the /predict endpoint with a naive default schedule
    const { data, isLive } = await fetchBackend<{ predicted_time_ms: number }>(
        "/predict",
        { code, schedule: [1, 1, 0, 0.0] }, // Naive: no tiling, no unroll
        { predicted_time_ms: mockResult.time }
    );

    if (isLive) {
        return {
            time: data.predicted_time_ms / 1000, // Convert ms to seconds for UI
            classification: "Predicted by AI Model (CodeBERT + CostModel)",
        };
    }

    return mockResult;
};

// ── Optimize Code ─────────────────────────────────────────────────────
interface ScheduleResult {
    tile_l1: number;
    tile_l2: number;
    unroll: number;
    vector: number;
    predicted_time_ms: number;
}

interface OptimizeResult {
    best: ScheduleResult;
    worst: ScheduleResult;
    speedup: number;
    search_time_sec: number;
    total_schedules: number;
}

export const fetchOptimizedProfile = async (code: string) => {
    const mockResult = {
        time: 12.4,
        classification: "Optimized: L2 Cache Tiling Applied",
        optimizedCode: `// Optimized with L2 Cache Tiling
#include <iostream>
#include <vector>

void process_data(std::vector<float>& data) {
    const int BLOCK_SIZE = 64; // Optimized for Zen 4 1MB L2 Cache
    const int n = data.size();
    
    // Tiled Processing for Cache Locality
    for (int i = 0; i < n; i += BLOCK_SIZE) {
        for (int j = i; j < std::min(i + BLOCK_SIZE, n); ++j) {
            data[j] = data[j] * 2.5f + 1.2f;
        }
    }
}
`,
    };

    const { data, isLive } = await fetchBackend<OptimizeResult>(
        "/optimize",
        { code },
        null as unknown as OptimizeResult,
        60000 // Longer timeout — batch inference over 5000 schedules
    );

    if (isLive && data) {
        const best = data.best;
        return {
            time: best.predicted_time_ms / 1000, // Convert ms to seconds
            classification: `AI-Optimized: Tile L1=${best.tile_l1}, L2=${best.tile_l2}, Unroll=${best.unroll} (${data.speedup.toFixed(1)}x speedup over worst, ${data.total_schedules} schedules searched in ${data.search_time_sec.toFixed(2)}s)`,
            optimizedCode: `// AI-Optimized Schedule (searched ${data.total_schedules} combinations)
// Best schedule found by CostModel:
//   Tile L1:  ${best.tile_l1}
//   Tile L2:  ${best.tile_l2}
//   Unroll:   ${best.unroll}
//   Vectorize: ${best.vector}
//   Predicted: ${best.predicted_time_ms.toFixed(2)} ms
//   Speedup:  ${data.speedup.toFixed(2)}x over worst schedule

${code}

// === RECOMMENDED TILING PARAMETERS ===
// Apply tile sizes: L1=${best.tile_l1}, L2=${best.tile_l2}
// Loop unroll factor: ${best.unroll}
`,
        };
    }

    // Fallback to mock
    return mockResult;
};

// ── Green Report (mock-only for now) ──────────────────────────────────
export const generateGreenReport = async (
    stats: any,
    classification: string
) => {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve(`## ESG Git Commit & PR Description

**Tech Change**: Applied ${classification} template.
**Speedup**: ${(stats.originalTime / stats.newTime).toFixed(2)}x.
**Green Impact**: 
- Saved ${Math.round(stats.savedEnergy)}J of Energy
- Reduced ${stats.savedCarbon.toFixed(2)}g of CO2

*This optimization ensures efficient CPU utilization, preventing GPU starvation and lowering datacenter operational costs and carbon footprint.*`);
        }, 1500);
    });
};

// ── EcoBot Chat (mock fallback for Gemini) ────────────────────────────
export const sendMessageToEcoBot = async (
    message: string,
    appState: string
) => {
    return new Promise((resolve) => {
        setTimeout(() => {
            if (appState === "optimized") {
                resolve(
                    "I see you've just optimized your code! The changes specifically target the AMD Zen 4 architecture by tiling the data to fit perfectly in the 1MB L2 cache, ensuring the CPU feeds your ML pipeline without stalling. Do you want to see how this translates to cloud billing savings?"
                );
            } else {
                resolve(
                    "Hello! I am EcoBot. Paste your C++ or Python code in the editor, and I'll help you green-ify it for optimal hardware performance!"
                );
            }
        }, 1000);
    });
};
