"""Hotel booking cancellation predictor — training script.

Dataset: Hotel Booking Demand (119,390 rows) — hotel_bookings.csv
Model: RandomForestClassifier (scikit-learn)
Leakage columns removed: reservation_status, reservation_status_date,
assigned_room_type (assigned after booking).
"""
import json
import os
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, roc_auc_score, precision_score, recall_score, f1_score, confusion_matrix
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "..", "data", "hotel_bookings.csv")
OUT = os.path.join(HERE, "artifacts")
os.makedirs(OUT, exist_ok=True)

df = pd.read_csv(DATA)
print("rows:", len(df), "| cancellation rate:", round(df.is_canceled.mean(), 3))

# ---- clean ---------------------------------------------------------------
df["children"] = df["children"].fillna(0)
df["country"] = df["country"].fillna("UNK")
df = df.drop(columns=["company", "agent"], errors="ignore")

df["total_nights"] = df["stays_in_weekend_nights"] + df["stays_in_week_nights"]
df["total_guests"] = df["adults"] + df["children"] + df["babies"]

TARGET = "is_canceled"

NUMERIC = [
    "lead_time", "arrival_date_week_number", "arrival_date_day_of_month",
    "stays_in_weekend_nights", "stays_in_week_nights", "total_nights",
    "adults", "children", "babies", "total_guests",
    "is_repeated_guest", "previous_cancellations", "previous_bookings_not_canceled",
    "booking_changes", "days_in_waiting_list", "adr",
    "required_car_parking_spaces", "total_of_special_requests",
]
CATEGORICAL = [
    "hotel", "arrival_date_month", "meal", "market_segment",
    "distribution_channel", "reserved_room_type", "deposit_type", "customer_type",
]

# leakage columns are never in the feature list
assert TARGET not in NUMERIC and "reservation_status" not in NUMERIC

X = df[NUMERIC + CATEGORICAL]
y = df[TARGET]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

pre = ColumnTransformer([
    ("num", "passthrough", NUMERIC),
    ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL),
])

rf = Pipeline([
    ("pre", pre),
    ("clf", RandomForestClassifier(n_estimators=200, max_depth=12, random_state=42, n_jobs=-1)),
])
rf.fit(X_train, y_train)

lr = Pipeline([
    ("pre", pre),
    ("clf", LogisticRegression(max_iter=2000)),
])
lr.fit(X_train, y_train)


def evaluate(model, name):
    p = model.predict(X_test)
    proba = model.predict_proba(X_test)[:, 1]
    return {
        "name": name,
        "accuracy": round(float(accuracy_score(y_test, p)), 3),
        "precision": round(float(precision_score(y_test, p)), 3),
        "recall": round(float(recall_score(y_test, p)), 3),
        "f1": round(float(f1_score(y_test, p)), 3),
        "roc_auc": round(float(roc_auc_score(y_test, proba)), 3),
        "confusion_matrix": confusion_matrix(y_test, p).tolist(),
    }


metrics = {
    "rows": int(len(df)),
    "cancel_rate": round(float(y.mean()), 3),
    "train_rows": int(len(X_train)),
    "test_rows": int(len(X_test)),
    "models": [evaluate(rf, "RandomForest"), evaluate(lr, "LogisticRegression")],
}

# feature importance (top 15)
names = rf.named_steps["pre"].get_feature_names_out()
imp = rf.named_steps["clf"].feature_importances_
order = np.argsort(imp)[::-1][:15]
metrics["top_features"] = [{"name": str(names[i]), "importance": round(float(imp[i]), 3)} for i in order]

# ---- export the RandomForest for the browser (compact JSON) --------------
def tree_to_json(est):
    t = est.tree_
    return {
        "f": t.feature.tolist(),
        "t": [round(float(x), 4) for x in t.threshold.tolist()],
        "l": t.children_left.tolist(),
        "r": t.children_right.tolist(),
        "v": [round(float(v[0][1] / (v[0][0] + v[0][1] or 1)), 5) for v in t.value],
    }

enc = rf.named_steps["pre"].named_transformers_["cat"]
cats = {col: list(enc.categories_[i]) for i, col in enumerate(CATEGORICAL)}

# a smaller forest for the in-browser demo (keeps the HTML light)
small = Pipeline([
    ("pre", pre),
    ("clf", RandomForestClassifier(n_estimators=30, max_depth=8, random_state=42, n_jobs=-1)),
])
small.fit(X_train, y_train)
print("small RF AUC:", round(float(roc_auc_score(y_test, small.predict_proba(X_test)[:, 1])), 3))

# logistic-regression coefficients -> per-prediction factor contributions
lr_names = [str(n) for n in lr.named_steps["pre"].get_feature_names_out()]
lr_coef = [round(float(c), 4) for c in lr.named_steps["clf"].coef_[0]]
lr_intercept = round(float(lr.named_steps["clf"].intercept_[0]), 4)

model_json = {
    "numeric": NUMERIC,
    "categorical": CATEGORICAL,
    "categories": cats,
    "trees": [tree_to_json(e) for e in small.named_steps["clf"].estimators_],
    "base": round(float(np.mean([e.tree_.value[0][0][1] / e.tree_.value[0][0].sum() for e in small.named_steps["clf"].estimators_])), 4),
    "lr": {"names": lr_names, "coef": lr_coef, "intercept": lr_intercept},
}
with open(os.path.join(OUT, "model.json"), "w") as f:
    json.dump(model_json, f)
with open(os.path.join(OUT, "metrics.json"), "w") as f:
    json.dump(metrics, f, indent=2)

print(json.dumps(metrics, indent=2)[:1200])
print("model.json size:", os.path.getsize(os.path.join(OUT, "model.json")))
