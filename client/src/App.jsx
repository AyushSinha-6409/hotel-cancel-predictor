import { useEffect, useMemo, useState } from "react";
import { predict } from "./api.js";
import { CITY_PROFILES, ACTIONS } from "./cities.js";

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


function CityView() {
  const [results, setResults] = useState(null);
  const [selected, setSelected] = useState(null);
  const [whatIf, setWhatIf] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all(CITY_PROFILES.map((c) => predict(c.profile))).then((r) => {
      if (!cancelled) setResults(r);
    });
    return () => { cancelled = true; };
  }, []);

  async function pick(i) {
    setSelected(i);
    setWhatIf(null);
    const p = CITY_PROFILES[i].profile;
    const base = results[i].probability;

    const scenarios = [
      { label: "switch to a Direct booking channel", profile: { ...p, market_segment: "Direct", distribution_channel: "Direct" } },
      { label: "take a non-refundable deposit", profile: { ...p, deposit_type: "Non Refund" } },
      { label: "ask for 2 special requests", profile: { ...p, total_of_special_requests: 2 } },
      { label: "offer parking", profile: { ...p, required_car_parking_spaces: 1 } },
      { label: "change the customer type to Group", profile: { ...p, customer_type: "Group" } },
    ];
    const outs = await Promise.all(scenarios.map((sc) => predict(sc.profile)));

    let best = -1;
    outs.forEach((o, k) => {
      if (o.probability < base && (best === -1 || o.probability < outs[best].probability)) best = k;
    });

    if (best === -1) {
      setWhatIf({ text: "None of the levers tried here lowered the risk for this profile — send a reconfirmation email and watch the top driver above." });
    } else {
      setWhatIf({
        text: `If you ${scenarios[best].label}, risk goes from ${Math.round(base * 100)}% to ${Math.round(outs[best].probability * 100)}%.`,
      });
    }
  }

  if (!results) return <div className="card"><p className="muted">Scoring the cities…</p></div>;

  const order = results.map((r, i) => ({ i, r })).sort((a, b) => b.r.probability - a.r.probability);
  const sel = selected !== null ? results[selected] : null;

  return (
    <>
      <section className="card">
        <h2>Your hotels, city by city</h2>
        <p className="muted small">
          Each city carries a typical booking mix (lead time, ADR, segment, deposit policy). Click a city to see
          its cancellation risk and what to do about it. The city profiles are editable assumptions — the model
          is trained on 119,390 real bookings.
        </p>
        <div className="city-grid">
          {order.map(({ i, r }) => (
            <button key={CITY_PROFILES[i].city} className={"city-card " + (selected === i ? "on" : "")} onClick={() => pick(i)}>
              <span className="city-name">{CITY_PROFILES[i].city}</span>
              <span className="city-state muted small">{CITY_PROFILES[i].state}</span>
              <span className={"city-pct " + r.risk}>{Math.round(r.probability * 100)}%</span>
            </button>
          ))}
        </div>
      </section>

      {sel && (
        <section className="card city-detail">
          <h2>{CITY_PROFILES[selected].city} — {Math.round(sel.probability * 100)}% cancellation risk</h2>
          <p className="muted small">{CITY_PROFILES[selected].note}</p>
          <div className="gauge">
            <div className="gauge-fill" style={{ width: Math.round(sel.probability * 100) + "%", background: sel.risk === "high" ? "#b3261e" : sel.risk === "medium" ? "#b26a00" : "#0b6b4d" }} />
          </div>
          <p className="risk-label">What drives it</p>
          <ul className="factors">
            {sel.factors.map((f) => (
              <li key={f.name}>
                <span className="fname">{f.name.replace(/_/g, " ")}</span>
                <span className={"fval " + (f.impact >= 0 ? "up" : "down")}>{f.impact >= 0 ? "▲" : "▼"} {Math.abs(f.impact).toFixed(2)}</span>
              </li>
            ))}
          </ul>
          {whatIf && <p className="whatif">{whatIf.text}</p>}
          <p className="muted small">
            What a hotel owner can do: {ACTIONS[(sel.factors[0]?.name || "").replace(/ /g, "_")] || "Watch the top driver above."}
          </p>
        </section>
      )}
    </>
  );
}

export default function App() {
  const [form, setForm] = useState(DEFAULTS);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("booking");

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

      <nav className="tabs">
        <button className={tab === "booking" ? "tab on" : "tab"} onClick={() => setTab("booking")}>Single booking</button>
        <button className={tab === "cities" ? "tab on" : "tab"} onClick={() => setTab("cities")}>City view — hotel owner</button>
      </nav>

      {tab === "cities" ? <CityView /> : (
      <>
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

      </>
      )}

      <footer className="footer muted small">Hotel Cancellation Predictor v1.0 · build 2026-12-25 · RandomForest (scikit-learn) · FastAPI · React</footer>
    </div>
  );
}
