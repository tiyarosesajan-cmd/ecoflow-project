import torch
import itertools
import numpy as np
import time
from transformers import AutoTokenizer
from model import CostModel

# --- CONFIGURATION ---
MODEL_PATH = "best_model.pth"
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

def find_optimal_schedule(code_snippet):
    print(f"--- 🚀 Initializing Auto-Scheduler on {DEVICE}... ---")
    
    # 1. Load Model
    model = CostModel(schedule_feature_size=4).to(DEVICE)
    try:
        model.load_state_dict(torch.load(MODEL_PATH, map_location=DEVICE))
        model.eval() # Turn off training features like Dropout
    except FileNotFoundError:
        print(f"❌ Error: {MODEL_PATH} not found. Did you run train.py?")
        return

    tokenizer = AutoTokenizer.from_pretrained("microsoft/codebert-base")

# 2. Define the MASSIVE Search Space (5000 schedules)
    # We include powers of 2 and common memory block multiples
    t_options = [
        1, 2, 4, 8, 12, 16, 24, 32, 40, 48, 56, 64, 
        80, 96, 112, 128, 160, 192, 224, 256, 320, 384, 448, 512, 1024
    ]
    
    t1_options = t_options  # 25 options
    t2_options = t_options  # 25 options
    unroll_options = [0, 1, 2, 4, 8, 16, 32, 64] # 8 options
    vec_options = [0.0] # 1 option
    
    # Math: 25 * 25 * 8 * 1 = exactly 5000 schedules!
    all_schedules = list(itertools.product(t1_options, t2_options, unroll_options, vec_options))

    num_schedules = len(all_schedules)
    print(f"🔍 Generated {num_schedules} schedule combinations.")

    # Start Stopwatch for User Latency
    start_time = time.time()

    # 3. Process Code (COMPUTE ONCE TRICK)
    # We only tokenize and pass the code through CodeBERT one single time.
    inputs = tokenizer(code_snippet, return_tensors="pt", padding="max_length", truncation=True, max_length=512)
    input_ids = inputs["input_ids"].to(DEVICE)
    mask = inputs["attention_mask"].to(DEVICE)

    with torch.no_grad():
        # A. Run heavy CodeBERT once
        code_output = model.codebert(input_ids=input_ids, attention_mask=mask)
        code_embedding = code_output.last_hidden_state[:, 0, :] # Shape: [1, 768]
        
        # B. Duplicate that understanding 294 times
        code_embedding_expanded = code_embedding.expand(num_schedules, -1) # Shape: [294, 768]
        
        # C. Process all 294 schedules simultaneously
        sched_tensor = torch.tensor(all_schedules, dtype=torch.float32).to(DEVICE)
        schedule_embedding = model.schedule_mlp(sched_tensor) # Shape: [294, 32]
        
        # D. Combine and get predictions instantly
        combined = torch.cat((code_embedding_expanded, schedule_embedding), dim=1)
        predictions_log = model.regressor(combined).squeeze() # Shape: [294]

    # Convert log-space to milliseconds
    predictions_ms = np.expm1(predictions_log.cpu().numpy())

    # Stop Stopwatch
    search_time = time.time() - start_time

    # 4. Find the Winner & Loser
    best_idx = np.argmin(predictions_ms)
    worst_idx = np.argmax(predictions_ms)

    best_schedule = all_schedules[best_idx]
    worst_schedule = all_schedules[worst_idx]

    # 5. Print Results
    print("\n🏆 --- OPTIMIZATION RESULTS --- 🏆")
    print(f"⏱️  Search completed in: {search_time:.4f} seconds\n")
    
    print("🟢 BEST SCHEDULE FOUND:")
    print(f"   Tile L1:  {best_schedule[0]}")
    print(f"   Tile L2:  {best_schedule[1]}")
    print(f"   Unroll:   {best_schedule[2]}")
    print(f"   Vector:   {best_schedule[3]}")
    print(f"   Predicted Time: {predictions_ms[best_idx]:.2f} ms")
    
    print("\n🔴 WORST SCHEDULE (Avoid these!):")
    print(f"   Schedule: {worst_schedule}")
    print(f"   Predicted Time: {predictions_ms[worst_idx]:.2f} ms")
    
    speedup = predictions_ms[worst_idx] / predictions_ms[best_idx]
    print(f"\n🔥 AI Speedup Factor: {speedup:.2f}x faster than the worst choice!")

if __name__ == "__main__":
    # Test with a matrix multiplication loop
    test_code = """
    for (int i = 0; i < 1024; i++) {
        for (int j = 0; j < 1024; j++) {
            C[i][j] = A[i][j] + B[i][j];
        }
    }
    """
    find_optimal_schedule(test_code)
