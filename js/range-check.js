// Shared "is the plan inside what the model has seen?" check for driver (covariate) forecasts.
// Lab.rangeCheck.num(name, pastValues, plannedValues, fmt)  -> row for a numeric driver
// Lab.rangeCheck.cat(name, pastValues, plannedValues)       -> row for a categorical driver (0 / "" = inactive)
// Lab.rangeCheck.table(rows, opts)                          -> HTML table, plus a one-line verdict
// Status: "in" (inside past range), "out" (numeric value beyond past min or max), "new" (a category never seen in the history).
// Follows the definitions in Pan et al. (2026), CovNovBench, arXiv 2611.33732.
(function () {
  const f2 = (v) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2));

  function num(name, past, plan, fmt = f2) {
    const p = past.filter(Number.isFinite), q = plan.filter(Number.isFinite);
    const lo = Math.min(...p), hi = Math.max(...p), qlo = Math.min(...q), qhi = Math.max(...q), span = hi - lo || Math.abs(hi) || 1;
    const beyond = Math.max(0, qhi - hi, lo - qlo);
    const status = !q.length ? "in" : beyond > 1e-9 ? "out" : "in";
    const side = qhi - hi > lo - qlo ? "above the past maximum" : "below the past minimum";
    return {
      name, status,
      past: `${fmt(lo)} to ${fmt(hi)}`,
      plan: !q.length ? "none" : qlo === qhi ? fmt(qlo) : `${fmt(qlo)} to ${fmt(qhi)}`,
      note: status === "out" ? `${fmt(beyond)} ${side} (${Math.round((100 * beyond) / span)}% of the past range)` : "inside the past range",
      beyond, lo, hi,
    };
  }

  function cat(name, past, plan, label = (v) => String(v)) {
    const active = (v) => v !== 0 && v !== "" && v != null && v !== false;
    const P = new Set(past.filter(active)), Q = [...new Set(plan.filter(active))];
    const unseen = Q.filter((v) => !P.has(v));
    const status = unseen.length ? "new" : "in";
    const note = !unseen.length ? (Q.length ? "seen before" : "not used in the plan")
      : P.size ? `${unseen.map(label).join(", ")} never seen before (a switch to a new policy)` : `never active in the history (first-ever use)`;
    return { name, status, past: P.size ? [...P].map(label).join(", ") : "never", plan: Q.length ? Q.map(label).join(", ") : "none", note };
  }

  const PILL = { in: ["ok", "inside"], out: ["warn", "outside"], new: ["warn", "new"] };
  function table(rows, o = {}) {
    const th = (t) => `<th style="text-align:left;padding:4px 6px;border-bottom:1px solid var(--line);font-weight:500;color:var(--muted)">${t}</th>`;
    const td = (t, x = "") => `<td style="padding:4px 6px;border-bottom:1px solid var(--grid);${x}">${t}</td>`;
    const bad = rows.filter((r) => r.status !== "in");
    const verdict = bad.length
      ? `<p class="hint" style="margin:6px 0 0;color:var(--warm)">${bad.length === 1 ? `${bad[0].name} is` : `${bad.length} drivers are`} outside what the model has seen. ${o.outMsg || "Its forecast there is an assumption, not evidence: compare with a simple sanity check or test it small first."}</p>`
      : `<p class="hint" style="margin:6px 0 0">${o.inMsg || "Every planned driver is inside its past range."}</p>`;
    if (o.compact) // stacked layout for narrow side panels
      return `<div style="display:grid;gap:6px;font-size:.82rem">${rows.map((r) => `<div><div class="ro"><b>${r.name}</b><span class="pill ${PILL[r.status][0]}" title="${r.note}">${PILL[r.status][1]}</span></div><div style="color:var(--muted);font-variant-numeric:tabular-nums">past ${r.past} · planned ${r.plan}</div></div>`).join("")}</div>${verdict}`;
    return `<div style="overflow-x:auto"><table class="rc" style="width:100%;border-collapse:collapse;font-size:.82rem;font-variant-numeric:tabular-nums">
      <tr>${th("Driver")}${th("Past")}${th("Planned")}${th("Check")}</tr>
      ${rows.map((r) => `<tr>${td(r.name)}${td(r.past)}${td(r.plan)}${td(`<span class="pill ${PILL[r.status][0]}" title="${r.note}">${PILL[r.status][1]}</span>`)}</tr>`).join("")}
    </table></div>${verdict}`;
  }

  Lab.rangeCheck = { num, cat, table };
})();
