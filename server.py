"""
EcoFlow Model Server
FastAPI backend wrapping the CostModel for execution time prediction.
Run with: python server.py
"""

import os
import time
import itertools
import numpy as np
import torch
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transformers import AutoTokenizer
from model import CostModel
import psutil
import cpuinfo

# ── Configuration ──────────────────────────────────────────────────────
MODEL_PATH = "best_model.pth"
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

# ── Global state (loaded once at startup) ──────────────────────────────
model = None
tokenizer = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load model and tokenizer once on server startup."""
    global model, tokenizer

    print(f"🚀 Loading CostModel on {DEVICE}...")
    model = CostModel(schedule_feature_size=4).to(DEVICE)

    if not os.path.exists(MODEL_PATH):
        print(f"⚠️  Warning: {MODEL_PATH} not found. Predictions will fail.")
    else:
        model.load_state_dict(torch.load(MODEL_PATH, map_location=DEVICE, weights_only=True))
        model.eval()
        print("✅ Model loaded successfully.")

    print("📦 Loading CodeBERT tokenizer...")
    tokenizer = AutoTokenizer.from_pretrained("microsoft/codebert-base")
    print("✅ Tokenizer loaded.")

    yield  # Server runs

    print("🛑 Shutting down model server.")


app = FastAPI(title="EcoFlow Model API", lifespan=lifespan)

# Allow Next.js dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request / Response schemas ─────────────────────────────────────────
class PredictRequest(BaseModel):
    code: str
    schedule: list[float]  # [T1, T2, Unroll, Vec]


class PredictResponse(BaseModel):
    predicted_time_ms: float


class OptimizeRequest(BaseModel):
    code: str


class ScheduleResult(BaseModel):
    tile_l1: float
    tile_l2: float
    unroll: float
    vector: float
    predicted_time_ms: float


class OptimizeResponse(BaseModel):
    best: ScheduleResult
    worst: ScheduleResult
    speedup: float
    search_time_sec: float
    total_schedules: int


# ── TDP lookup for common CPUs (Watts) ─────────────────────────────────
TDP_TABLE = {
    # AMD Ryzen 5000 series
    "5500": 65, "5600": 65, "5600X": 65, "5600G": 65,
    "5700X": 65, "5700G": 65, "5800X": 105, "5800X3D": 105,
    "5900X": 105, "5950X": 105,
    # AMD Ryzen 7000 series
    "7600": 65, "7600X": 105, "7700": 65, "7700X": 105,
    "7800X3D": 120, "7900X": 170, "7950X": 170, "7950X3D": 120,
    # AMD Ryzen 9000 series
    "9600X": 65, "9700X": 65, "9800X3D": 120, "9900X": 120, "9950X": 170,
    # Intel 12th gen
    "12400": 65, "12600K": 125, "12700K": 125, "12900K": 125,
    # Intel 13th gen
    "13400": 65, "13600K": 125, "13700K": 125, "13900K": 125,
    # Intel 14th gen
    "14400": 65, "14600K": 125, "14700K": 125, "14900K": 125,
}


def lookup_tdp(brand_string: str) -> int:
    """Try to find TDP by matching known model numbers in the CPU brand string."""
    for model_key, tdp in TDP_TABLE.items():
        if model_key in brand_string:
            return tdp
    return 65  # Safe default


# ── Endpoints ──────────────────────────────────────────────────────────
@app.get("/health")
async def health():
    return {
        "status": "ok",
        "model_loaded": model is not None,
        "device": DEVICE,
    }


@app.get("/hardware")
async def hardware():
    """Detect real CPU specs from the host machine."""
    try:
        info = cpuinfo.get_cpu_info()
        brand = info.get("brand_raw", "Unknown CPU")
        physical_cores = psutil.cpu_count(logical=False) or psutil.cpu_count(logical=True) or 0
        tdp = lookup_tdp(brand)

        return {
            "cpuModel": brand,
            "cores": physical_cores,
            "tdp": tdp,
        }
    except Exception as e:
        print(f"⚠️ Hardware detection failed: {e}")
        return {
            "cpuModel": "Unknown CPU",
            "cores": psutil.cpu_count(logical=True) or 4,
            "tdp": 65,
        }


@app.post("/predict", response_model=PredictResponse)
async def predict(req: PredictRequest):
    """Predict execution time for a single code + schedule combination."""
    inputs = tokenizer(
        req.code,
        return_tensors="pt",
        padding="max_length",
        truncation=True,
        max_length=512,
    )
    input_ids = inputs["input_ids"].to(DEVICE)
    mask = inputs["attention_mask"].to(DEVICE)
    sched_tensor = torch.tensor([req.schedule], dtype=torch.float32).to(DEVICE)

    with torch.no_grad():
        pred_log = model(input_ids, mask, sched_tensor).squeeze().item()

    predicted_ms = float(np.expm1(pred_log))
    return PredictResponse(predicted_time_ms=predicted_ms)


@app.post("/optimize", response_model=OptimizeResponse)
async def optimize(req: OptimizeRequest):
    """Search 5000 schedule combos and return best / worst."""
    start = time.time()

    # Build search space (same as searcher.py)
    t_options = [
        1, 2, 4, 8, 12, 16, 24, 32, 40, 48, 56, 64,
        80, 96, 112, 128, 160, 192, 224, 256, 320, 384, 448, 512, 1024,
    ]
    unroll_options = [0, 1, 2, 4, 8, 16, 32, 64]
    vec_options = [0.0]

    all_schedules = list(
        itertools.product(t_options, t_options, unroll_options, vec_options)
    )
    num_schedules = len(all_schedules)

    # Tokenize code once
    inputs = tokenizer(
        req.code,
        return_tensors="pt",
        padding="max_length",
        truncation=True,
        max_length=512,
    )
    input_ids = inputs["input_ids"].to(DEVICE)
    mask = inputs["attention_mask"].to(DEVICE)

    with torch.no_grad():
        # Run CodeBERT once, expand to all schedules
        code_output = model.codebert(input_ids=input_ids, attention_mask=mask)
        code_embedding = code_output.last_hidden_state[:, 0, :]
        code_expanded = code_embedding.expand(num_schedules, -1)

        # Run all schedules in one batch
        sched_tensor = torch.tensor(all_schedules, dtype=torch.float32).to(DEVICE)
        sched_embedding = model.schedule_mlp(sched_tensor)

        combined = torch.cat((code_expanded, sched_embedding), dim=1)
        predictions_log = model.regressor(combined).squeeze()

    predictions_ms = np.expm1(predictions_log.cpu().numpy())

    best_idx = int(np.argmin(predictions_ms))
    worst_idx = int(np.argmax(predictions_ms))
    best_s = all_schedules[best_idx]
    worst_s = all_schedules[worst_idx]
    speedup = float(predictions_ms[worst_idx] / predictions_ms[best_idx])
    search_time = time.time() - start

    return OptimizeResponse(
        best=ScheduleResult(
            tile_l1=best_s[0],
            tile_l2=best_s[1],
            unroll=best_s[2],
            vector=best_s[3],
            predicted_time_ms=float(predictions_ms[best_idx]),
        ),
        worst=ScheduleResult(
            tile_l1=worst_s[0],
            tile_l2=worst_s[1],
            unroll=worst_s[2],
            vector=worst_s[3],
            predicted_time_ms=float(predictions_ms[worst_idx]),
        ),
        speedup=speedup,
        search_time_sec=search_time,
        total_schedules=num_schedules,
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)
