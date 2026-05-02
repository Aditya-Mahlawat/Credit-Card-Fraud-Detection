from fastapi import FastAPI
from pydantic import BaseModel
import joblib
import pandas as pd
from fastapi.middleware.cors import CORSMiddleware
import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), '../src'))
from features import add_features

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

bundle = joblib.load("../models/fraud_xgb.joblib")
model, TH = bundle["model"], bundle["threshold"]

class Tx(BaseModel):
    amount: float
    merchant_cat: str
    merchant_id_hash: str
    card_id_hash: str
    city: str
    country: str
    device_type: str
    channel: str
    hour: int
    dayofweek: int
    prev_24h_tx_count_card: float
    prev_24h_amt_card: float
    prev_1h_tx_count_card: float
    velocity_amt_1h: float
    is_international: bool
    is_night: bool

@app.post("/score")
def score(txs: list[Tx]):
    df = pd.DataFrame([t.model_dump() for t in txs])
    df = add_features(df)
    CAT = ["merchant_cat","city","country","device_type","channel","is_international",
       "is_night","is_weekend","merchant_cat_rare"]
    df[CAT] = df[CAT].astype("object")
    
    proba = model.predict_proba(df)[:,1].tolist()
    decision = ["REVIEW" if p>=TH else "ALLOW" for p in proba]
    return [{"prob":p, "decision":d} for p,d in zip(proba, decision)]

@app.post("/stream")
def stream(tx: Tx):
    df = pd.DataFrame([tx.model_dump()])
    df = add_features(df)
    CAT = ["merchant_cat","city","country","device_type","channel","is_international",
       "is_night","is_weekend","merchant_cat_rare"]
    df[CAT] = df[CAT].astype("object")
    
    p = float(model.predict_proba(df)[0,1])
    return {"prob": p, "decision": "REVIEW" if p>=TH else "ALLOW"}
