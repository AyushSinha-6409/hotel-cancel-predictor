/* Prediction client.
   Normal mode: POST /api/predict (FastAPI backend).
   Demo mode (GitHub Pages): window.__HOTEL_DEMO__ = true -> the exported forest + LR
   coefficients in window.__MODEL__ are evaluated in the browser. */

const DEMO = typeof window !== "undefined" && window.__HOTEL_DEMO__ === true;
const MODEL = typeof window !== "undefined" ? window.__MODEL__ : null;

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

function localPredict(booking) {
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

  const res = await fetch("/api/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(booking),
  });
  if (!res.ok) throw new Error("Prediction failed (" + res.status + ")");
  return res.json();
}
