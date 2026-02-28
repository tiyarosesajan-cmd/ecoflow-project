import torch
import torch.nn as nn
from torch.utils.data import DataLoader, random_split
from transformers import AutoTokenizer
from torch.optim import AdamW
from tqdm import tqdm
import numpy as np

from dataset import CompilerDataset
from model import CostModel

# --- CONFIGURATION ---
BATCH_SIZE = 16
EPOCHS = 20
LEARNING_RATE = 2e-5
DATA_FILE = "training_data_final.csv"  # The 5k dataset
SAVE_PATH = "best_model.pth"

def train():
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"--- 🚀 Training on: {device} ---")

    # 1. Load Data
    tokenizer = AutoTokenizer.from_pretrained("microsoft/codebert-base")
    full_dataset = CompilerDataset(DATA_FILE, tokenizer)
    
    train_size = int(0.8 * len(full_dataset))
    val_size = len(full_dataset) - train_size
    train_data, val_data = random_split(full_dataset, [train_size, val_size])
    
    train_loader = DataLoader(train_data, batch_size=BATCH_SIZE, shuffle=True)
    val_loader = DataLoader(val_data, batch_size=BATCH_SIZE)
    
    print(f"    Train Samples: {len(train_data)}")
    print(f"    Val Samples:   {len(val_data)}")

    # 2. Setup Model
    model = CostModel(schedule_feature_size=4).to(device)
    optimizer = AdamW(model.parameters(), lr=LEARNING_RATE)
    criterion = nn.MSELoss(reduction='none') 

    best_val_loss = float('inf')

    # 3. Training Loop
    for epoch in range(EPOCHS):
        print(f"\n--- Epoch {epoch+1}/{EPOCHS} ---")
        model.train()
        loop = tqdm(train_loader, leave=True)
        
        for batch in loop:
            input_ids = batch['input_ids'].to(device)
            mask = batch['attention_mask'].to(device)
            schedules = batch['schedule_features'].to(device)
            labels = batch['labels'].to(device)

            optimizer.zero_grad()
            outputs = model(input_ids, mask, schedules).squeeze()
            
            # Weighted Loss: 5x penalty if Unrolling > 0
            raw_loss = criterion(outputs, labels)
            unroll_factor = schedules[:, 2] 
            weights = torch.where(unroll_factor > 0, 5.0, 1.0)
            final_loss = (raw_loss * weights).mean()

            final_loss.backward()
            optimizer.step()

            loop.set_description(f"Loss: {final_loss.item():.4f}")

        # 4. Validation
        model.eval()
        val_loss = 0
        with torch.no_grad():
            for batch in val_loader:
                input_ids = batch['input_ids'].to(device)
                mask = batch['attention_mask'].to(device)
                schedules = batch['schedule_features'].to(device)
                labels = batch['labels'].to(device)

                outputs = model(input_ids, mask, schedules).squeeze()
                loss = nn.MSELoss()(outputs, labels)
                val_loss += loss.item()

        avg_val_loss = val_loss / len(val_loader)
        print(f"    Avg Val Loss: {avg_val_loss:.4f}")

        # Save Best Model
        if avg_val_loss < best_val_loss:
            best_val_loss = avg_val_loss
            torch.save(model.state_dict(), SAVE_PATH)
            print(f"    🏆 Saved new best model to {SAVE_PATH}")

if __name__ == "__main__":
    train()