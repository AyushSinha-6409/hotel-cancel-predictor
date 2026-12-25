import { useMemo, useState } from "react";
import { predict } from "./api.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const DEFAULTS = {
  hotel: "City Hotel",
  lead_time: 30,
  arrival_date_week_number: 20,
  arrival_date_day_of_month: 15,
  stays_in_weekend_nights: 1,
  stays_in_week_nights: 2,
  adults: 2,
  children: 0,
  babies: 0,
  is_repeated_guest: 0,
  previous_cancellations: 0,
  previous_bookings_not_canceled: 0,
  booking_changes: 0,
  days_in_waiting_list: 0,
  adr: 100,
  required_car_parking_spaces: 0,
  total_of_special_requests: 1,
  arrival_date_month: "July",
  meal: "BB",
  market_segment: "Online TA",
  distribution_channel: "TA/TO",
  reserved_room_type: "A",
  deposit_type: "No Deposit",
  customer_type: "Transient",
};

const OPTIONS = {
  hotel: ["City Hotel", "Resort Hotel"],
  meal: ["BB", "HB", "FB", "SC", "Undefined"],
  market_segment: ["Online TA", "Offline TA/TO", "Groups", "Direct", "Corporate", "Complementary", "Aviation"],
  distribution_channel: ["TA/TO", "Direct", "Corporate", "GDS"],
  reserved_room_type: ["A", "B", "C", "D", "E", "F", "G", "H"],
  deposit_type: ["No Deposit", "Refundable", "Non Refund"],
  customer_type: ["Transient", "Transient-Party", "Contract", "Group"],
  arrival_date_month: MONTHS,
};

const PRESETS = {
  "Last-minute booking": { lead_time: 2, deposit_type: "No Deposit", total_of_special_requests: 2, adr: 120 },
  "Group block, no deposit": { market_segment: "Groups", deposit_type: "No Deposit", lead_time: 90, previous_cancellations: 0, total_of_special_requests: 0 },
  "Repeat guest, refundable": { is_repeated_guest: 1, deposit_type: "Refundable", total_of_special_requests: 3, previous_bookings_not_canceled: 4, lead_time: 20 },
  "High-risk profile": { lead_time: 180, deposit_type: "No Deposit", previous_cancellations: 2, total_of_special_requests: 0, adr: 80 },
};

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export default function App() {
  const [form, setForm] = useState(DEFAULTS);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });

  async function run(e) {
    if (e) e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const out = await predict(form);
      setResult(out);
    } catch (err) {
      setError(err.message || "Prediction failed");
    } finally {
      setBusy(false);
    }
  }

  function applyPreset(name) {
    setForm({ ...DEFAULTS, ...PRESETS[name] });
    setResult(null);
  }

  const pct = result ? Math.round(result.probability * 100) : 0;
  const color = result ? (result.risk === "high" ? "#b3261e" : result.risk === "medium" ? "#b26a00" : "#0b6b4d") : "#1e3a8a";

  return (
    <div className="app">
      <header className="hero">
        <p className="kicker">Hotel Booking Demand · 119,390 bookings · RandomForest</p>
        <h1>Will this booking be cancelled?</h1>
        <p className="sub">
          Enter a reservation and the model estimates the cancellation risk — and shows which factors pushed it up or down.
        </p>
      </header>

      <div className="presets">
        {Object.keys(PRESETS).map((name) => (
          <button key={name} className="chip" onClick={() => applyPreset(name)}>{name}</button>
        ))}
      </div>

      <div className="layout">
        <form className="card form" onSubmit={run}>
          <h2>Booking details</h2>

          <div className="grid">
            <Field label="Hotel type">
              <select value={form.hotel} onChange={set("hotel")}>{OPTIONS.hotel.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Lead time (days before arrival)">
              <input type="number" min="0" max="800" value={form.lead_time} onChange={set("lead_time")} />
            </Field>
            <Field label="Arrival month">
              <select value={form.arrival_date_month} onChange={set("arrival_date_month")}>{OPTIONS.arrival_date_month.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Weekend nights">
              <input type="number" min="0" max="20" value={form.stays_in_weekend_nights} onChange={set("stays_in_weekend_nights")} />
            </Field>
            <Field label="Week nights">
              <input type="number" min="0" max="60" value={form.stays_in_week_nights} onChange={set("stays_in_week_nights")} />
            </Field>
            <Field label="Adults">
              <input type="number" min="0" max="10" value={form.adults} onChange={set("adults")} />
            </Field>
            <Field label="Children">
              <input type="number" min="0" max="10" value={form.children} onChange={set("children")} />
            </Field>
            <Field label="Babies">
              <input type="number" min="0" max="10" value={form.babies} onChange={set("babies")} />
            </Field>
            <Field label="Meal">
              <select value={form.meal} onChange={set("meal")}>{OPTIONS.meal.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Market segment">
              <select value={form.market_segment} onChange={set("market_segment")}>{OPTIONS.market_segment.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Distribution channel">
              <select value={form.distribution_channel} onChange={set("distribution_channel")}>{OPTIONS.distribution_channel.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Room type">
              <select value={form.reserved_room_type} onChange={set("reserved_room_type")}>{OPTIONS.reserved_room_type.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Deposit">
              <select value={form.deposit_type} onChange={set("deposit_type")}>{OPTIONS.deposit_type.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Customer type">
              <select value={form.customer_type} onChange={set("customer_type")}>{OPTIONS.customer_type.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Average daily rate (₹/€)">
              <input type="number" min="0" max="5000" step="1" value={form.adr} onChange={set("adr")} />
            </Field>
            <Field label="Special requests">
              <input type="number" min="0" max="10" value={form.total_of_special_requests} onChange={set("total_of_special_requests")} />
            </Field>
            <Field label="Previous cancellations">
              <input type="number" min="0" max="20" value={form.previous_cancellations} onChange={set("previous_cancellations")} />
            </Field>
            <Field label="Booking changes">
              <input type="number" min="0" max="20" value={form.booking_changes} onChange={set("booking_changes")} />
            </Field>
            <Field label="Parking spaces">
              <input type="number" min="0" max="5" value={form.required_car_parking_spaces} onChange={set("required_car_parking_spaces")} />
            </Field>
            <Field label="Days in waiting list">
              <input type="number" min="0" max="400" value={form.days_in_waiting_list} onChange={set("days_in_waiting_list")} />
            </Field>
            <Field label="Repeat guest">
              <select value={form.is_repeated_guest} onChange={(e) => setForm({ ...form, is_repeated_guest: Number(e.target.value) })}>
                <option value={0}>No</option>
                <option value={1}>Yes</option>
              </select>
            </Field>
          </div>

          {error && <div className="error">{error}</div>}
          <button className="btn primary" disabled={busy}>{busy ? "Predicting…" : "Predict cancellation risk"}</button>
        </form>

        <aside className="card result" style={{ borderColor: color }}>
          <h2>Prediction</h2>
          {!result ? (
            <p className="muted">Fill the form and press Predict. Or try a preset above.</p>
          ) : (
            <>
              <div className="gauge">
                <div className="gauge-fill" style={{ width: pct + "%", background: color }} />
              </div>
              <div className="pct" style={{ color }}>{pct}%</div>
              <p className={`risk ${result.risk}`}>{result.risk === "high" ? "High risk of cancellation" : result.risk === "medium" ? "Medium risk" : "Low risk — likely to stay"}</p>

              <h3>What drives it</h3>
              <ul className="factors">
                {result.factors.map((f) => (
                  <li key={f.name}>
                    <span className="fname">{f.name.replace(/_/g, " ")}</span>
                    <span className={"fval " + (f.impact >= 0 ? "up" : "down")}>
                      {f.impact >= 0 ? "▲" : "▼"} {Math.abs(f.impact).toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="muted small">▲ pushes the cancellation risk up, ▼ pulls it down (logistic-regression contribution).</p>
            </>
          )}
        </aside>
      </div>

      <footer className="footer muted small">Hotel Cancellation Predictor v1.0 · build 2026-12-25 · RandomForest (scikit-learn) · FastAPI · React</footer>
    </div>
  );
}
