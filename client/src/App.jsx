import { useEffect, useMemo, useRef, useState } from "react";
import { predict, localPredict, ensureModel } from "./api.js";
import { CITY_PROFILES, ACTIONS } from "./cities.js";
import SAMPLES from "./samples.json";
import METRICS from "./metrics.json";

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

const HELP = {
  lead_time: "Days between the booking date and arrival. Longer = more time to change plans.",
  adr: "Average Daily Rate — the nightly price of the room (in EUR, as in the dataset).",
  deposit_type: "No Deposit / Refundable / Non Refund — whether the guest paid a deposit at booking.",
  market_segment: "Where the booking came from: Online TA, Groups, Direct, Corporate…",
  total_of_special_requests: "Number of requests like a high floor, extra pillow or late check-in.",
  previous_cancellations: "How many earlier bookings this guest has cancelled.",
  required_car_parking_spaces: "Parking spaces the guest asked for.",
  customer_type: "Transient (individual), Transient-Party, Contract or Group.",
  arrival_date_month: "Month of arrival — season matters for cancellations.",
  meal: "Meal plan booked: BB (bed & breakfast), HB, FB, SC or Undefined.",
};

const RISK_COLOR = { high: "#b3261e", medium: "#b26a00", low: "#0b6b4d" };
const euro = (n) => "€" + Math.round(n).toLocaleString("en-IN");
const pct = (p) => Math.round(p * 100) + "%";
const nightsOf = (b) => Math.max(1, (Number(b.stays_in_weekend_nights) || 0) + (Number(b.stays_in_week_nights) || 0));

function Field({ label, help, children }) {
  return (
    <label className="field" title={help || undefined}>
      <span>
        {label}
        {help && <em className="q" aria-hidden="true">?</em>}
      </span>
      {children}
    </label>
  );
}

/* ------------------------------ single booking ------------------------------ */

function BookingView({ form, setForm, result, setResult, busy, error, setError }) {
  const [actual, setActual] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        setError("");
        const out = await predict(form);
        setResult(out);
      } catch (err) {
        setError(err.message || "Prediction failed");
      }
    }, 300);
    return () => clearTimeout(timer.current);
  }, [form]);

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });
    setActual(null);
  };

  function applyPreset(name) {
    setForm({ ...DEFAULTS, ...PRESETS[name] });
    setActual(null);
  }

  function loadReal() {
    const row = SAMPLES[Math.floor(Math.random() * SAMPLES.length)];
    const { is_canceled, ...booking } = row;
    setForm({ ...DEFAULTS, ...booking });
    setActual(is_canceled);
  }

  const nights = nightsOf(form);
  const revenueAtRisk = result ? result.probability * (Number(form.adr) || 0) * nights : 0;

  return (
    <>
      <div className="presets">
        {Object.keys(PRESETS).map((name) => (
          <button key={name} className="chip" onClick={() => applyPreset(name)}>{name}</button>
        ))}
        <button className="chip alt" onClick={loadReal}>Load a real booking</button>
      </div>

      {actual !== null && (
        <p className="actual">
          Real booking loaded — actual outcome: <b>{actual ? "cancelled" : "stayed"}</b>. The model's prediction is on the right.
        </p>
      )}

      <div className="layout">
        <form className="card form" onSubmit={(e) => e.preventDefault()}>
          <h2>Booking details <span className="muted small">· updates live</span></h2>

          <div className="grid">
            <Field label="Hotel type" help="City hotel or resort hotel.">
              <select value={form.hotel} onChange={set("hotel")}>{OPTIONS.hotel.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Lead time (days)" help={HELP.lead_time}>
              <input type="number" min="0" max="800" value={form.lead_time} onChange={set("lead_time")} />
            </Field>
            <Field label="Arrival month" help={HELP.arrival_date_month}>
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
            <Field label="Meal" help={HELP.meal}>
              <select value={form.meal} onChange={set("meal")}>{OPTIONS.meal.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Market segment" help={HELP.market_segment}>
              <select value={form.market_segment} onChange={set("market_segment")}>{OPTIONS.market_segment.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Distribution channel">
              <select value={form.distribution_channel} onChange={set("distribution_channel")}>{OPTIONS.distribution_channel.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Room type">
              <select value={form.reserved_room_type} onChange={set("reserved_room_type")}>{OPTIONS.reserved_room_type.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Deposit" help={HELP.deposit_type}>
              <select value={form.deposit_type} onChange={set("deposit_type")}>{OPTIONS.deposit_type.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Customer type" help={HELP.customer_type}>
              <select value={form.customer_type} onChange={set("customer_type")}>{OPTIONS.customer_type.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <Field label="Average daily rate (€)" help={HELP.adr}>
              <input type="number" min="0" max="5000" step="1" value={form.adr} onChange={set("adr")} />
            </Field>
            <Field label="Special requests" help={HELP.total_of_special_requests}>
              <input type="number" min="0" max="10" value={form.total_of_special_requests} onChange={set("total_of_special_requests")} />
            </Field>
            <Field label="Previous cancellations" help={HELP.previous_cancellations}>
              <input type="number" min="0" max="20" value={form.previous_cancellations} onChange={set("previous_cancellations")} />
            </Field>
            <Field label="Booking changes">
              <input type="number" min="0" max="20" value={form.booking_changes} onChange={set("booking_changes")} />
            </Field>
            <Field label="Parking spaces" help={HELP.required_car_parking_spaces}>
              <input type="number" min="0" max="5" value={form.required_car_parking_spaces} onChange={set("required_car_parking_spaces")} />
            </Field>
            <Field label="Days in waiting list">
              <input type="number" min="0" max="400" value={form.days_in_waiting_list} onChange={set("days_in_waiting_list")} />
            </Field>
            <Field label="Repeat guest">
              <select value={form.is_repeated_guest} onChange={(e) => { setForm({ ...form, is_repeated_guest: Number(e.target.value) }); setActual(null); }}>
                <option value={0}>No</option>
                <option value={1}>Yes</option>
              </select>
            </Field>
          </div>

          {error && <div className="error">{error}</div>}
        </form>

        <aside className="card result" style={{ borderColor: result ? RISK_COLOR[result.risk] : "#dce4f0" }}>
          <h2>Prediction</h2>
          {!result ? (
            <p className="muted">{busy ? "Predicting…" : "Fill the form and the prediction updates as you type."}</p>
          ) : (
            <>
              <div className="gauge">
                <div className="gauge-fill" style={{ width: pct(result.probability), background: RISK_COLOR[result.risk] }} />
              </div>
              <div className="pct" style={{ color: RISK_COLOR[result.risk] }}>{pct(result.probability)}</div>
              <p className={`risk ${result.risk}`}>
                {result.risk === "high" ? "High risk of cancellation" : result.risk === "medium" ? "Medium risk" : "Low risk — likely to stay"}
              </p>

              <div className="kpi">
                <span>Expected revenue at risk</span>
                <strong>{euro(revenueAtRisk)}</strong>
                <small className="muted">{pct(result.probability)} × {euro(form.adr)} × {nights} night{nights > 1 ? "s" : ""}</small>
              </div>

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
  );
}

/* ------------------------------ city view ------------------------------ */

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
      setWhatIf({ text: `If you ${scenarios[best].label}, risk goes from ${pct(base)} to ${pct(outs[best].probability)}.` });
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
              <span className={"city-pct " + r.risk}>{pct(r.probability)}</span>
            </button>
          ))}
        </div>
      </section>

      {sel && (
        <section className="card city-detail">
          <h2>{CITY_PROFILES[selected].city} — {pct(sel.probability)} cancellation risk</h2>
          <p className="muted small">{CITY_PROFILES[selected].note}</p>
          <div className="gauge">
            <div className="gauge-fill" style={{ width: pct(sel.probability), background: RISK_COLOR[sel.risk] }} />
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

/* ------------------------------ batch CSV ------------------------------ */

function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else inQuotes = false;
      } else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); if (row.some((c) => c.trim() !== "")) rows.push(row); }

  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => {
    const o = {};
    header.forEach((h, i) => (o[h] = (r[i] ?? "").trim()));
    return o;
  });
}

function sampleCsv() {
  const cols = ["lead_time", "deposit_type", "market_segment", "adr", "stays_in_weekend_nights", "stays_in_week_nights", "total_of_special_requests", "previous_cancellations", "arrival_date_month", "customer_type", "is_canceled"];
  const lines = [cols.join(",")];
  SAMPLES.forEach((s) => lines.push(cols.map((c) => s[c] ?? "").join(",")));
  return lines.join("\n");
}

function downloadCsv(filename, text) {
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function BatchView() {
  const [rows, setRows] = useState(null);
  const [scored, setScored] = useState(null);
  const [threshold, setThreshold] = useState(45);
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    ensureModel().then((m) => setReady(Boolean(m)));
  }, []);

  function scoreAll(parsed) {
    if (!parsed.length) { setError("No rows found in the file."); return; }
    const out = parsed.map((raw, i) => {
      const booking = { ...DEFAULTS };
      Object.keys(raw).forEach((k) => {
        if (k in booking) {
          const v = raw[k];
          booking[k] = typeof DEFAULTS[k] === "number" ? Number(v) || 0 : v || DEFAULTS[k];
        }
      });
      const r = localPredict(booking);
      const p = r ? r.probability : 0;
      return {
        i: i + 1,
        lead_time: booking.lead_time,
        deposit_type: booking.deposit_type,
        market_segment: booking.market_segment,
        adr: booking.adr,
        nights: nightsOf(booking),
        probability: p,
        expected: p * booking.adr * nightsOf(booking),
        actual: raw.is_canceled !== undefined && raw.is_canceled !== "" ? Number(raw.is_canceled) : null,
      };
    });
    out.sort((a, b) => b.probability - a.probability);
    setScored(out);
    setRows(parsed.length);
    setError("");
  }

  function onFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => scoreAll(parseCSV(String(reader.result)));
    reader.readAsText(file);
  }

  const summary = useMemo(() => {
    if (!scored) return null;
    const expectedCancels = scored.reduce((s, r) => s + r.probability, 0);
    const revenue = scored.reduce((s, r) => s + r.expected, 0);
    const flagged = scored.filter((r) => r.probability * 100 >= threshold).length;
    return { n: scored.length, expectedCancels, revenue, flagged };
  }, [scored, threshold]);

  const visible = scored ? (onlyFlagged ? scored.filter((r) => r.probability * 100 >= threshold) : scored) : [];

  function exportCsv() {
    const lines = ["row,lead_time,deposit_type,market_segment,adr,nights,probability,expected_loss,flagged"];
    visible.forEach((r) => lines.push([r.i, r.lead_time, r.deposit_type, r.market_segment, r.adr, r.nights, r.probability.toFixed(3), r.expected.toFixed(2), r.probability * 100 >= threshold ? 1 : 0].join(",")));
    downloadCsv("cancellation-risks.csv", lines.join("\n"));
  }

  return (
    <section className="card">
      <h2>Batch scoring</h2>
      <p className="muted small">
        Upload a bookings CSV (columns like <code>lead_time</code>, <code>deposit_type</code>, <code>adr</code>,
        <code>stays_in_week_nights</code>, <code>total_of_special_requests</code>…). Every row gets a risk score,
        the expected cancellations and the revenue at risk. The file never leaves your browser.
      </p>

      <div className="batch-controls">
        <label className="file-btn">
          <input type="file" accept=".csv,text/csv" onChange={onFile} />
          <span>Choose CSV file</span>
        </label>
        <button className="chip" onClick={() => scoreAll(parseCSV(sampleCsv()))}>Try the 12 sample bookings</button>
        {rows !== null && <span className="muted small">{rows} rows scored</span>}
      </div>

      {!ready && <p className="muted small">Loading the model for local scoring…</p>}
      {error && <div className="error">{error}</div>}

      {summary && (
        <>
          <div className="kpis">
            <div className="kpi-box"><span>Bookings</span><strong>{summary.n}</strong></div>
            <div className="kpi-box"><span>Expected cancellations</span><strong>{summary.expectedCancels.toFixed(1)}</strong><small className="muted">{pct(summary.expectedCancels / summary.n)} of the file</small></div>
            <div className="kpi-box"><span>Revenue at risk</span><strong>{euro(summary.revenue)}</strong></div>
            <div className="kpi-box"><span>Flagged (≥ {threshold}%)</span><strong>{summary.flagged}</strong></div>
          </div>

          <div className="threshold">
            <label>
              Flag bookings above <b>{threshold}%</b>
              <input type="range" min="10" max="90" value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />
            </label>
            <label className="check">
              <input type="checkbox" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} /> show only flagged
            </label>
            <button className="chip" onClick={exportCsv}>Export CSV</button>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>#</th><th>Lead time</th><th>Deposit</th><th>Segment</th><th>ADR</th><th>Nights</th><th>Risk</th><th>Expected loss</th>{scored.some((r) => r.actual !== null) && <th>Actual</th>}</tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.i} className={r.probability * 100 >= threshold ? "flag" : ""}>
                    <td>{r.i}</td>
                    <td>{r.lead_time}</td>
                    <td>{r.deposit_type}</td>
                    <td>{r.market_segment}</td>
                    <td>{r.adr}</td>
                    <td>{r.nights}</td>
                    <td><b style={{ color: RISK_COLOR[r.probability >= 0.55 ? "high" : r.probability >= 0.35 ? "medium" : "low"] }}>{pct(r.probability)}</b></td>
                    <td>{euro(r.expected)}</td>
                    {scored.some((x) => x.actual !== null) && <td>{r.actual === null ? "—" : r.actual ? "Cancelled" : "Stayed"}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

/* ------------------------------ model card ------------------------------ */

function ModelCard() {
  const [monthRisk, setMonthRisk] = useState(null);

  useEffect(() => {
    ensureModel().then((m) => {
      if (!m) return;
      setMonthRisk(MONTHS.map((mo) => localPredict({ ...DEFAULTS, arrival_date_month: mo }).probability));
    });
  }, []);

  const rf = METRICS.models[0];
  const lr = METRICS.models[1];
  const cm = rf.confusion_matrix;
  const maxImp = Math.max(...METRICS.top_features.map((f) => f.importance));

  return (
    <>
      <section className="card">
        <h2>Model card</h2>
        <p className="muted small">
          Dataset: Hotel Booking Demand — {METRICS.rows.toLocaleString("en-IN")} bookings, {pct(METRICS.cancel_rate)} cancelled ·
          {METRICS.train_rows.toLocaleString("en-IN")} train / {METRICS.test_rows.toLocaleString("en-IN")} test · leakage columns removed
          (<code>reservation_status</code>, <code>reservation_status_date</code>, <code>assigned_room_type</code>).
        </p>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Model</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1</th><th>ROC-AUC</th></tr>
            </thead>
            <tbody>
              {METRICS.models.map((m) => (
                <tr key={m.name}>
                  <td><b>{m.name}</b></td>
                  <td>{m.accuracy.toFixed(3)}</td>
                  <td>{m.precision.toFixed(3)}</td>
                  <td>{m.recall.toFixed(3)}</td>
                  <td>{m.f1.toFixed(3)}</td>
                  <td><b>{m.roc_auc.toFixed(3)}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="two-col">
          <div>
            <h3>Confusion matrix — RandomForest (test set)</h3>
            <table className="table cm">
              <thead><tr><th></th><th>Predicted stay</th><th>Predicted cancel</th></tr></thead>
              <tbody>
                <tr><th>Actual stay</th><td>{cm[0][0].toLocaleString("en-IN")}</td><td>{cm[0][1].toLocaleString("en-IN")}</td></tr>
                <tr><th>Actual cancel</th><td>{cm[1][0].toLocaleString("en-IN")}</td><td>{cm[1][1].toLocaleString("en-IN")}</td></tr>
              </tbody>
            </table>
            <p className="muted small">The model catches {pct(rf.recall)} of real cancellations. Precision {pct(rf.precision)} means most flagged bookings really do cancel.</p>
          </div>

          <div>
            <h3>Top features by importance</h3>
            <ul className="bars">
              {METRICS.top_features.map((f) => (
                <li key={f.name}>
                  <span className="bar-name">{f.name.replace("cat__", "").replace("num__", "").replace(/_/g, " ")}</span>
                  <span className="bar"><span style={{ width: Math.round((f.importance / maxImp) * 100) + "%" }} /></span>
                  <span className="bar-val">{f.importance.toFixed(3)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Risk by arrival month</h2>
        <p className="muted small">Baseline booking (30-day lead time, no deposit, ADR €100, 2 special requests) scored for each month.</p>
        {!monthRisk ? (
          <p className="muted small">Loading…</p>
        ) : (
          <div className="month-chart">
            {monthRisk.map((p, i) => (
              <div className="month-col" key={MONTHS[i]}>
                <span className="month-val">{Math.round(p * 100)}%</span>
                <span className="month-bar" style={{ height: Math.max(4, Math.round(p * 100)) + "%" }} />
                <span className="month-name">{MONTHS[i].slice(0, 3)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

/* ------------------------------ app ------------------------------ */

export default function App() {
  const [tab, setTab] = useState("booking");
  const [form, setForm] = useState(DEFAULTS);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem("hc_dark") === "1"; } catch { return false; }
  });

  useEffect(() => {
    document.body.classList.toggle("dark", dark);
    try { localStorage.setItem("hc_dark", dark ? "1" : "0"); } catch { /* ignore */ }
  }, [dark]);

  return (
    <div className="app">
      <header className="hero">
        <div className="hero-row">
          <div>
            <p className="kicker">Hotel Booking Demand · 119,390 bookings · RandomForest</p>
            <h1>Will this booking be cancelled?</h1>
            <p className="sub">
              Enter a reservation and the model estimates the cancellation risk — and shows which factors pushed it up or down.
            </p>
          </div>
          <button className="dark-toggle" onClick={() => setDark(!dark)} aria-label="Toggle dark mode">
            {dark ? "Light mode" : "Dark mode"}
          </button>
        </div>
      </header>

      <nav className="tabs">
        <button className={tab === "booking" ? "tab on" : "tab"} onClick={() => setTab("booking")}>Single booking</button>
        <button className={tab === "cities" ? "tab on" : "tab"} onClick={() => setTab("cities")}>City view — hotel owner</button>
        <button className={tab === "batch" ? "tab on" : "tab"} onClick={() => setTab("batch")}>Batch CSV</button>
        <button className={tab === "model" ? "tab on" : "tab"} onClick={() => setTab("model")}>Model card</button>
      </nav>

      {tab === "booking" && (
        <BookingView form={form} setForm={setForm} result={result} setResult={setResult} busy={busy} error={error} setError={setError} />
      )}
      {tab === "cities" && <CityView />}
      {tab === "batch" && <BatchView />}
      {tab === "model" && <ModelCard />}

      <footer className="footer muted small">Hotel Cancellation Predictor v1.1 · build 2026-12-25 · RandomForest (scikit-learn) · FastAPI · React</footer>
    </div>
  );
}
