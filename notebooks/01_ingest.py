import pandas as pd
import numpy as np
import os

def generate_synthetic_data(n=50000):
    np.random.seed(42)
    
    # Generate features
    amount = np.random.exponential(scale=50, size=n) + 1.0
    hour = np.random.randint(0, 24, size=n)
    dayofweek = np.random.randint(0, 7, size=n)
    
    prev_24h_tx_count_card = np.random.randint(1, 20, size=n)
    prev_24h_amt_card = prev_24h_tx_count_card * np.random.uniform(10, 100, size=n)
    prev_1h_tx_count_card = np.random.randint(0, 5, size=n)
    velocity_amt_1h = prev_1h_tx_count_card * np.random.uniform(10, 100, size=n)
    
    is_international = np.random.choice([True, False], size=n, p=[0.05, 0.95])
    is_night = (hour < 6) | (hour > 22)
    
    # Fraud probabilities
    logits = -5.0 + 0.01 * amount
    logits += 1.5 * is_international
    logits += 1.0 * is_night
    logits += 0.5 * (prev_1h_tx_count_card > 3)
    
    probs = 1 / (1 + np.exp(-logits))
    is_fraud = (np.random.rand(n) < probs).astype(int)
    
    df = pd.DataFrame({
        "tx_id": [f"TX_{i:07d}" for i in range(n)],
        "ts": pd.date_range(start="2024-01-01", periods=n, freq="min").strftime("%Y-%m-%d %H:%M:%S"),
        "amount": amount,
        "merchant_cat": np.random.choice(["Retail", "Travel", "Digital", "Dining", "Groceries"], size=n),
        "merchant_id_hash": [f"M_{np.random.randint(1000):04d}" for _ in range(n)],
        "card_id_hash": [f"C_{np.random.randint(5000):04d}" for _ in range(n)],
        "city": np.random.choice(["NY", "SF", "CHI", "MIA", "DAL"], size=n),
        "country": np.random.choice(["US", "CA", "UK", "IN", "AU"], size=n),
        "device_type": np.random.choice(["Mobile", "Desktop", "Tablet"], size=n),
        "channel": np.random.choice(["Online", "InStore"], size=n),
        "hour": hour,
        "dayofweek": dayofweek,
        "prev_24h_tx_count_card": prev_24h_tx_count_card.astype(float),
        "prev_24h_amt_card": prev_24h_amt_card,
        "prev_1h_tx_count_card": prev_1h_tx_count_card.astype(float),
        "velocity_amt_1h": velocity_amt_1h,
        "is_international": is_international,
        "is_night": is_night,
        "is_fraud": is_fraud
    })
    
    SCHEMA = {"tx_id":"string","ts":"string","amount":"float64","merchant_cat":"string",
        "merchant_id_hash":"string","card_id_hash":"string","city":"string","country":"string",
        "device_type":"string","channel":"string","hour":"int64","dayofweek":"int64",
        "prev_24h_tx_count_card":"float64","prev_24h_amt_card":"float64",
        "prev_1h_tx_count_card":"float64","velocity_amt_1h":"float64",
        "is_international":"bool","is_night":"bool","is_fraud":"int64"}
        
    df = df.astype(SCHEMA)
    os.makedirs("../data", exist_ok=True)
    df.to_parquet("../data/transactions.parquet")
    print("Generated synthetic data.")
    print("Shape:", df.shape)
    print("Fraud rate:", df.is_fraud.mean())

if __name__ == "__main__":
    generate_synthetic_data()
