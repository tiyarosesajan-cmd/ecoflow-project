import torch
import torch.nn as nn
from transformers import AutoModel

class CostModel(nn.Module):
    def __init__(self, schedule_feature_size=4):
        super(CostModel, self).__init__()
        
        # 1. The Code Head (CodeBERT)
        # This reads the C++ text and turns it into a 768-dimensional vector
        self.codebert = AutoModel.from_pretrained("microsoft/codebert-base")
        
        # 2. The Schedule Head (MLP)
        # This reads the 4 schedule numbers (T1, T2, Unroll, Vec) 
        # and expands them into a 32-dimensional vector
        self.schedule_mlp = nn.Sequential(
            nn.Linear(schedule_feature_size, 64),
            nn.ReLU(),
            nn.Linear(64, 32),
            nn.ReLU()
        )
        
        # 3. The Regressor (The Judge)
        # This takes the combined knowledge (768 + 32 = 800) and predicts 1 final number (Time)
        self.regressor = nn.Sequential(
            nn.Linear(768 + 32, 256),
            nn.ReLU(),
            nn.Dropout(0.2), # Prevents overfitting
            nn.Linear(256, 64),
            nn.ReLU(),
            nn.Linear(64, 1)
        )

    def forward(self, input_ids, attention_mask, schedule_features):
        # A. Process Code
        # We only care about the [CLS] token (index 0), which contains the summary of the whole code
        code_output = self.codebert(input_ids=input_ids, attention_mask=attention_mask)
        code_embedding = code_output.last_hidden_state[:, 0, :] 
        
        # B. Process Schedule
        schedule_embedding = self.schedule_mlp(schedule_features)
        
        # C. Fuse them together
        combined_features = torch.cat((code_embedding, schedule_embedding), dim=1)
        
        # D. Predict
        prediction = self.regressor(combined_features)
        
        return prediction