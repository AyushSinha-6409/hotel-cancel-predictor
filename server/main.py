"""Hotel booking cancellation predictor — FastAPI backend.

Loads the exported RandomForest (model.json) and the logistic-regression
coefficients (for per-prediction factor explanations). No joblib needed:
the forest is traversed directly from the JSON.
"""
import json
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, "..", "ml", "artifacts")

MODEL = json.load(open(os.path.join(ART, "model.json")))
METRICS = json.load(open(os.path.join(ART, "metrics.json")))

NUMERIC = MODEL["numeric"]
CATEGORICAL = MODEL["categorical"]
CATS = MODEL["categories"]
TREES = MODEL["trees"]
LR = MODEL["lr"]

app = FastAPI(title="Hotel Cancellation Predictor", version="1.0.0")
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
)


def build_vector(b: dict):
    """numeric values + one-hot categorical block, in the same order the model was trained on."""
    vec = [float(b.get(name, 0) or 0) for name in NUMERIC]
    names = ["num__" + n for n in NUMERIC]

    for col in CATEGORICAL:
        value = str(b.get(col, ""))
        for cat in CATS[col]:
            vec.append(1.0 if value == cat else 0.0)
            names.append(f"cat__{col}_{cat}")
    return vec, names


def forest_proba(vec):
    total = 0.0
    for tree in TREES:
        i = 0
        while tree["l"][i] != -1:
            f = tree["f"][i]
            i = tree["l"][i] if vec[f] <= tree["t"][i] else tree["r"][i]
        total += tree["v"][i]
    return total / len(TREES)


def lr_contributions(vec):
    coef = LR["coef"]
    parts = [(LR["names"][i], coef[i] * vec[i]) for i in range(len(coef))]
    parts.sort(key=lambda x: x[1], reverse=True)
    return parts


class Booking(BaseModel):
    hotel: str = "City Hotel"
    lead_time: float = 30
    arrival_date_week_number: float = 20
    arrival_date_day_of_month: float = 15
    stays_in_weekend_nights: float = 1
    stays_in_week_nights: float = 2
    adults: float = 2
    children: float = 0
    babies: float = 0
    is_repeated_guest: float = 0
    previous_cancellations: float = 0
    previous_bookings_not_canceled: float = 0
    booking_changes: float = 0
    days_in_waiting_list: float = 0
    adr: float = 100
    required_car_parking_spaces: float = 0
    total_of_special_requests: float = 1
    arrival_date_month: str = "July"
    meal: str = "BB"
    market_segment: str = "Online TA"
    distribution_channel: str = "TA/TO"
    reserved_room_type: str = "A"
    deposit_type: str = "No Deposit"
    customer_type: str = "Transient"


@app.get("/api/health")
def health():
    return {"ok": True, "rows": METRICS["rows"], "cancel_rate": METRICS["cancel_rate"]}


@app.get("/api/model.json")
def model_json():
    """The exported forest + LR coefficients, so the browser can score batches locally."""
    return MODEL


@app.get("/api/model")
def model_info():
    return {
        "metrics": METRICS,
        "fields": {
            "numeric": NUMERIC,
            "categorical": CATEGORICAL,
            "categories": CATS,
        },
    }


@app.post("/api/predict")
def predict(b: Booking):
    vec, names = build_vector(b.model_dump())
    proba = forest_proba(vec)

    contrib = lr_contributions(vec)
    top = [
        {"name": n.replace("num__", "").replace("cat__", ""), "impact": round(v, 3)}
        for n, v in contrib[:6]
        if abs(v) > 0.01
    ]

    return {
        "probability": round(proba, 4),
        "risk": "high" if proba >= 0.55 else "medium" if proba >= 0.35 else "low",
        "factors": top,
    }
