# Hotel Booking Cancellation Predictor

A machine-learning app that estimates how likely a hotel reservation is to be cancelled — and shows which factors drive the risk.

**Dataset:** Hotel Booking Demand — 119,390 bookings (Kaggle)
**Model:** RandomForestClassifier (scikit-learn) — ROC-AUC 0.897
**Stack:** Python · scikit-learn · FastAPI · React (Vite)

---

## How it works

1. `ml/train.py` loads the CSV, cleans it and builds features.
2. It trains a **RandomForestClassifier** (200 trees, depth 12) and a **LogisticRegression** for comparison.
3. It exports a compact model (`ml/artifacts/model.json`) — 30 trees + logistic coefficients — that the FastAPI
   backend and the browser demo both evaluate.
4. The React front end sends the booking form to `POST /api/predict` and shows the probability, the risk band
   and the top factors (logistic-regression contribution per feature).

**Leakage columns dropped:** `reservation_status`, `reservation_status_date`, `assigned_room_type`
(these are known only after the booking is cancelled or the room is assigned), plus `agent` / `company`.

## Features used

Numeric (18): lead_time, arrival_date_week_number, arrival_date_day_of_month,
stays_in_weekend_nights, stays_in_week_nights, total_nights, adults, children, babies, total_guests,
is_repeated_guest, previous_cancellations, previous_bookings_not_canceled, booking_changes,
days_in_waiting_list, adr, required_car_parking_spaces, total_of_special_requests

Categorical (8): hotel, arrival_date_month, meal, market_segment, distribution_channel,
reserved_room_type, deposit_type, customer_type

## Results (test set, 23,878 bookings)

| Model | Accuracy | Precision | Recall | F1 | ROC-AUC |
|---|---|---|---|---|---|
| **RandomForest** | 0.82 | 0.876 | 0.60 | 0.712 | **0.897** |
| LogisticRegression | 0.809 | 0.839 | 0.60 | 0.700 | 0.851 |

Top features by importance: deposit type, lead time, special requests, previous cancellations, parking spaces.

## App tabs

- **Single booking** — 21-field form, prediction updates live as you type, revenue at risk
  (probability × ADR × nights), top factors, "Load a real booking" (from the dataset, shows the actual outcome),
  tooltips on the fields, 4 preset profiles.
- **City view — hotel owner** — 12 Indian cities with their predicted risk, drivers and a what-if line.
- **Batch CSV** — upload a bookings CSV: every row scored, expected cancellations, revenue at risk,
  flag-threshold slider (10–90%), "show only flagged", export CSV. Runs entirely in the browser.
- **Model card** — accuracy / precision / recall / F1 / ROC-AUC for both models, confusion matrix,
  top-15 feature importances, risk by arrival month chart.
- **Dark mode** toggle (saved in localStorage).

## Project structure

```
hotel-cancel/
├── data/hotel_bookings.csv      # 119,390 rows
├── ml/
│   ├── train.py                 # training + export
│   └── artifacts/
│       ├── model.json           # exported forest + LR coefficients
│       └── metrics.json
├── server/main.py               # FastAPI: /api/predict, /api/model, /api/health
├── client/                      # React (Vite) front end
│   └── src/App.jsx, api.js, styles.css
├── docs/index.html              # single-file demo for GitHub Pages
├── LICENSE
└── README.md
```

## Run it locally

```bash
# 1. train (optional — artifacts are already in the repo)
cd ml && python3 train.py

# 2. API
cd server
pip install fastapi uvicorn
uvicorn main:app --port 4400

# 3. React front end
cd client
npm install
npm run dev        # http://localhost:5175
```

## API

| Method | Endpoint | What it does |
|---|---|---|
| POST | `/api/predict` | booking JSON → `{ probability, risk, factors }` |
| GET | `/api/model` | metrics + field metadata |
| GET | `/api/health` | liveness check |

## Live demo

`docs/index.html` is a single-file build that runs the 30-tree forest in the browser.
Publish with GitHub Pages: **Settings → Pages → Deploy from a branch → `main`, folder `/docs` → Save**

Site: `https://ayushsinha-6409.github.io/hotel-cancel-predictor/`

## License

MIT — see `LICENSE`.
