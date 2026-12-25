/* Prediction client.
   - DEMO (GitHub Pages): window.__MODEL__ is embedded -> everything runs in the browser.
   - Dev: model is fetched once from /api/model.json; single-booking predictions go to
     the FastAPI backend (POST /api/predict), batch / chart scoring uses the same
     in-browser scorer so hundreds of rows are instant. */

let MODEL = typeof window !== "undefined" ? window.__MODEL__ || null : null;
const DEMO = typeof window !== "undefined" && window.__HOTEL_DEMO__ === true;

export async function ensureModel() {
  if (MODEL) return MODEL;
  try {
    const res = await fetch("/api/model.json");
    if (res.ok) MODEL = await res.json();
  } catch (e) {
    /* backend not reachable — caller falls back */
  }
  return MODEL;
}

export function hasModel() {
  return Boolean(MODEL);
}

function buildVector(booking) {
  const vec = MODEL.numeric.map((n) => Number(booking[n]) || 0);
  MODEL.categorical.forEach((col) => {
    const v = String(booking[col] ?? "");
    MODEL.categories[col].forEach((cat) => vec.push(v === cat ? 1 : 0));
  });
  return vec;
}

function forestProba(vec) {
  let total = 0;
  for (const t of MODEL.trees) {
    let i = 0;
    while (t.l[i] !== -1) i = vec[t.f[i]] <= t.t[i] ? t.l[i] : t.r[i];
    total += t.v[i];
  }
  return total / MODEL.trees.length;
}

/** Synchronous in-browser scoring (needs ensureModel() to have run). */
export function localPredict(booking) {
  if (!MODEL) return null;
  const vec = buildVector(booking);
  const proba = forestProba(vec);

  const coef = MODEL.lr.coef;
  const parts = coef.map((c, i) => [MODEL.lr.names[i], c * vec[i]]);
  parts.sort((a, b) => b[1] - a[1]);

  const factors = parts
    .slice(0, 6)
    .filter(([, v]) => Math.abs(v) > 0.01)
    .map(([n, v]) => ({
      name: n.replace("num__", "").replace("cat__", ""),
      impact: Number(v.toFixed(3)),
    }));

  return {
    probability: Number(proba.toFixed(4)),
    risk: proba >= 0.55 ? "high" : proba >= 0.35 ? "medium" : "low",
    factors,
  };
}

export async function predict(booking) {
  if (DEMO) return localPredict(booking);

  try {
    const res = await fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(booking),
    });
    if (!res.ok) throw new Error("Prediction failed (" + res.status + ")");
    return await res.json();
  } catch (e) {
    // backend offline -> use the in-browser model if we have it
    const local = localPredict(booking);
    if (local) return local;
    throw e;
  }
}
