# Credit Card Fraud Detection System

> **Real-time fraud scoring** with cost-sensitive threshold optimization for financial transactions.

## Project Structure
```
Credit-Card-Fraud-Detection/
├── data/                  # Generated parquet datasets
├── notebooks/             # Data ingestion scripts
│   └── 01_ingest.py       # Generates 50,000 synthetic transactions (~2.5% fraud)
├── src/                   # ML pipeline source
│   ├── features.py        # Feature engineering (velocity, ratios)
│   ├── pipeline.py        # Sklearn preprocessing pipeline
│   └── tune_optuna.py     # Optuna HPO + cost-optimal threshold selection
├── models/                # Saved model artifacts
│   └── fraud_xgb.joblib   # {model, threshold}
├── serving/               # FastAPI backend
│   └── app.py             # POST /score (batch) + POST /stream (single)
├── apps/web/              # Next.js 16 Fraud Ops Dashboard
└── venv/                  # Python virtual environment
```

## Quick Start

### 1. Generate Data & Train Model
```powershell
cd notebooks
..\venv\Scripts\python.exe 01_ingest.py

cd ..\src
..\venv\Scripts\python.exe tune_optuna.py
```

### 2. Run FastAPI Backend
```powershell
cd serving
..\venv\Scripts\python.exe -m uvicorn app:app --port 8000 --reload
```

### 3. Run Next.js Frontend
```powershell
cd apps\web
C:\Program Files\nodejs\npm.cmd run dev
```

## API Reference

### POST /score (batch)
```json
[
  {"amount": 2500.0, "is_international": true, "is_night": true, ...},
  {"amount": 25.0, "is_international": false, "is_night": false, ...}
]
```
**Response:**
```json
[
  {"prob": 0.96, "decision": "REVIEW"},
  {"prob": 0.13, "decision": "ALLOW"}
]
```

### POST /stream (single transaction)
Same schema as above but a single object.

## Tech Stack
- **ML**: XGBoost + Optuna HPO + Cost-Sensitive Threshold Optimization
- **Backend**: FastAPI + Uvicorn
- **Frontend**: Next.js 16 + TypeScript + TailwindCSS
- **Data**: Synthetic (50,000 transactions, ~2.5% fraud rate)
