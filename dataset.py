import torch
from torch.utils.data import Dataset
import pandas as pd
import numpy as np
import json

class CompilerDataset(Dataset):
    def __init__(self, csv_file, tokenizer, max_length=512):
        self.df = pd.read_csv(csv_file)
        self.tokenizer = tokenizer
        self.max_length = max_length

    def __len__(self):
        return len(self.df)

    def __getitem__(self, idx):
        row = self.df.iloc[idx]
        
        # 1. Prepare Code Input
        code_text = row['Code_String']
        encoding = self.tokenizer(
            code_text,
            return_tensors='pt',
            max_length=self.max_length,
            padding='max_length',
            truncation=True
        )

        # 2. Prepare Schedule Input (5k dataset used a JSON string)
        schedule_list = json.loads(row['Schedule_Vector'])

        # 3. Prepare Target (Log Transform)
        raw_time = float(row['Execution_Time'])
        log_time = np.log1p(raw_time) 

        return {
            'input_ids': encoding['input_ids'].squeeze(0),
            'attention_mask': encoding['attention_mask'].squeeze(0),
            'schedule_features': torch.tensor(schedule_list, dtype=torch.float32),
            'labels': torch.tensor(log_time, dtype=torch.float32)
        }