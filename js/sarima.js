// Seasonal ARIMA by exact maximum likelihood, used by the SARIMA page and the Forecast lab.
//   Lab.sarima.fit(y, { p, d, q, P, D, Q, m })  ->  parameters, AICc, one-step fits, residuals, and forecast(h)
// Signs: phi(B) Phi(B^m) (1-B)^d (1-B^m)^D y = c + theta(B) Theta(B^m) e, with theta(B) = 1 + theta1 B + ...  (as in R and statsmodels)
// How: the differenced series w is stationary, so its autocovariances follow from the parameters. The Durbin-Levinson recursion
// turns those into one-step predictions and their variances, which give the exact Gaussian likelihood. Nelder-Mead does the search.
(function () {
  // Multiply two polynomials in B, stored as arrays of coefficients.
  const mul = (a, b) => { const o = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => { if (x) b.forEach((y, j) => { o[i + j] += x * y; }); }); return o; };
  const at = (lag, v) => { const o = new Array(lag + 1).fill(0); o[0] = 1; o[lag] = v; return o; };
  const seasonal = (c, m) => { const o = new Array((c.length - 1) * m + 1).fill(0); c.forEach((v, i) => { o[i * m] = v; }); return o; };

  // Differencing polynomial (1-B)^d (1-B^m)^D, and the series it produces.
  function diffPoly(d, D, m) { let o = [1]; for (let i = 0; i < d; i++) o = mul(o, [1, -1]); for (let i = 0; i < D; i++) o = mul(o, at(m, -1)); return o; }
  function difference(y, d, D, m) { const g = diffPoly(d, D, m), k = g.length - 1; return y.slice(k).map((_, i) => g.reduce((s, c, j) => s + c * y[i + k - j], 0)); }

  // Unconstrained search values -> coefficients. Orders up to 2 go through partial autocorrelations, which keeps them stationary / invertible.
  const pair = (x, lim) => { const r = x.map((v) => lim * Math.tanh(v)); return r.length === 2 ? [r[0] * (1 - r[1]), r[1]] : r; };
  function unpack(x, o) {
    let i = 0; const take = (n) => x.slice(i, (i += n));
    return { phi: pair(take(o.p), 0.99), Phi: pair(take(o.P), 0.99), theta: pair(take(o.q), 0.9999).map((v, j) => (j === 1 ? -v : v)), Theta: pair(take(o.Q), 0.9999).map((v, j) => (j === 1 ? -v : v)) };
  }
  // Full lag polynomials: ar = phi(B)Phi(B^m) and ma = theta(B)Theta(B^m).
  const polys = (c, m) => ({ ar: mul([1, ...c.phi.map((v) => -v)], seasonal([1, ...c.Phi.map((v) => -v)], m)), ma: mul([1, ...c.theta], seasonal([1, ...c.Theta], m)) });

  // psi weights: how much a surprise j periods ago still matters today.
  function psiWeights(ar, ma, n) {
    const psi = new Array(n).fill(0);
    for (let j = 0; j < n; j++) { let v = j < ma.length ? ma[j] : 0; for (let i = 1; i < ar.length && i <= j; i++) if (ar[i]) v -= ar[i] * psi[j - i]; psi[j] = v; }
    return psi;
  }
  // Autocovariances 0..K of the ARMA process with unit surprise variance.
  function autocov(ar, ma, K) {
    const r = ar.length - 1, q = ma.length - 1, psi = psiWeights(ar, ma, q + 1);
    const rhs = (k) => { let s = 0; for (let j = k; j <= q; j++) s += ma[j] * psi[j - k]; return s; };
    const g = new Array(K + 1).fill(0);
    if (r) {
      const A = Array.from({ length: r + 1 }, () => new Array(r + 1).fill(0)), b = [];
      for (let k = 0; k <= r; k++) { b.push(rhs(k)); for (let j = 0; j <= r; j++) A[k][Math.abs(k - j)] += ar[j]; }
      Lab.solve(A, b).forEach((v, k) => { if (k <= K) g[k] = v; });
    }
    for (let k = r ? r + 1 : 0; k <= K; k++) { let s = rhs(k); for (let j = 1; j <= r; j++) if (ar[j]) s -= ar[j] * g[k - j]; g[k] = s; }
    return g;
  }
  // Durbin-Levinson: one-step errors and relative variances for w, with the mean estimated by generalised least squares when asked.
  // keep = true also returns row(t), the weights on past values used to predict step t.
  function levinson(w, g, withMean, keep) {
    const n = w.length, e = new Array(n), u = new Array(n), v = new Array(n), rows = keep ? [[]] : null;
    let a = [], vt = g[0], logv = 0, suu = 0, sue = 0;
    for (let t = 0; t < n; t++) {
      if (t) {
        let num = g[t]; for (let j = 0; j < t - 1; j++) num -= a[j] * g[t - 1 - j];
        const k = num / vt, b = new Array(t);
        for (let j = 0; j < t - 1; j++) b[j] = a[j] - k * a[t - 2 - j];
        b[t - 1] = k; a = b; vt = Math.max(vt * (1 - k * k), 1e-12);
        if (keep) rows.push(a);
      }
      let f = 0, o = 0; for (let j = 0; j < t; j++) { f += a[j] * w[t - 1 - j]; o += a[j]; }
      e[t] = w[t] - f; u[t] = 1 - o; v[t] = vt; logv += Math.log(vt); suu += u[t] * u[t] / vt; sue += u[t] * e[t] / vt;
    }
    const mu = withMean ? sue / suu : 0;
    let ss = 0; for (let t = 0; t < n; t++) { e[t] -= mu * u[t]; ss += e[t] * e[t] / v[t]; }
    const s2 = ss / n;
    return { mu, e, v, s2, m2ll: n * Math.log(2 * Math.PI * s2) + logv + n, rows };
  }
  function nelder(f, x0) {
    const n = x0.length; if (!n) return x0;
    let S = [x0, ...x0.map((_, i) => x0.map((v, j) => (i === j ? v + 0.4 : v)))].map((x) => ({ x, f: f(x) }));
    for (let it = 0; it < 150 * n; it++) {
      S.sort((a, b) => a.f - b.f);
      if (S[n].f - S[0].f < 1e-7) break;
      const c = x0.map((_, j) => S.slice(0, n).reduce((s, p) => s + p.x[j], 0) / n);
      const go = (t) => { const x = c.map((v, j) => v + t * (S[n].x[j] - v)); return { x, f: f(x) }; };
      const r = go(-1);
      if (r.f < S[0].f) { const ex = go(-2); S[n] = ex.f < r.f ? ex : r; }
      else if (r.f < S[n - 1].f) S[n] = r;
      else { const k = go(r.f < S[n].f ? -0.5 : 0.5); if (k.f < Math.min(r.f, S[n].f)) S[n] = k; else S = S.map((p, i) => { if (!i) return p; const x = p.x.map((v, j) => S[0].x[j] + 0.5 * (v - S[0].x[j])); return { x, f: f(x) }; }); }
    }
    return S.reduce((a, b) => (b.f < a.f ? b : a)).x;
  }

  const minLength = (o) => o.d + o.D * o.m + Math.max(8, o.p + o.q + o.P + o.Q + 5);

  // opts.fixed: coefficients { phi, Phi, theta, Theta } to use as they are, skipping the search.
  function fit(y, order, opts = {}) {
    const o = Object.assign({ p: 0, d: 0, q: 0, P: 0, D: 0, Q: 0, m: 12 }, order), { d, D, m } = o;
    const w = difference(y, d, D, m), n = w.length, withMean = d + D < 2, lag = y.length - n;
    const parts = (c, keep) => { const { ar, ma } = polys(c, m); return levinson(w, autocov(ar, ma, n), withMean, keep); };
    let coef = opts.fixed;
    if (!coef) {
      const nPar = o.p + o.q + o.P + o.Q, obj = (x) => { const v = parts(unpack(x, o)).m2ll; return isFinite(v) ? v : 1e12; };
      // Two starting points, because the likelihood can have more than one dip.
      const starts = nPar ? [new Array(nPar).fill(0.1), [...new Array(o.p).fill(0.3), ...new Array(o.P).fill(0.3), ...new Array(o.q).fill(-0.5), ...new Array(o.Q).fill(-0.8)]] : [[]];
      const ends = starts.map((s) => nelder(obj, s));
      coef = unpack(ends.reduce((a, b) => (obj(b) < obj(a) ? b : a)), o);
    }
    const { ar, ma } = polys(coef, m), R = parts(coef, true), mu = R.mu;
    // Best estimate of each surprise given the whole series, including the ones before it starts.
    // With these, the textbook equation holds exactly at every step.
    const u = new Array(n).fill(0);
    for (let t = 0; t < n; t++) { const s = R.e[t] / R.v[t], row = R.rows[t]; u[t] += s; for (let j = 0; j < t; j++) u[t - 1 - j] -= row[j] * s; }
    const pre = ma.length - 1, psi = psiWeights(ar, ma, n + pre), shocks = [];
    for (let s = -pre; s < n; s++) { let v = 0; for (let t = Math.max(s, 0); t < n; t++) v += psi[t - s] * u[t]; shocks.push(v); }
    const full = mul(ar, diffPoly(d, D, m)); // weights on past y are -full[k]
    const c = mu * ar.reduce((a, b) => a + b, 0);
    const k = o.p + o.q + o.P + o.Q + (withMean ? 1 : 0) + 1, aic = R.m2ll + 2 * k;
    const out = {
      order: o, coef, mu, c, withMean, sigma2: R.s2, k, n, lag, w, logLik: -R.m2ll / 2, aic, aicc: n - k - 1 > 0 ? aic + (2 * k * (k + 1)) / (n - k - 1) : Infinity,
      resid: R.e.map((e, t) => e / Math.sqrt(R.v[t])), // scaled so all have the same spread
      fitted: y.map((v, t) => (t < lag ? NaN : v - R.e[t - lag])),
      // surprise(t): estimated surprise at period t of y (0-based); 0 in the future
      surprise: (t) => { const i = t - lag + pre; return i >= 0 && i < shocks.length ? shocks[i] : 0; },
      yWeights: full.map((v, i) => (i ? -v : 0)), eWeights: ma.slice(),
    };
    out.forecast = (h) => {
      const z = y.slice();
      for (let i = 0; i < h; i++) { const t = z.length; let f = c; for (let j = 1; j < full.length; j++) f -= full[j] * z[t - j]; for (let j = 1; j < ma.length; j++) f += ma[j] * out.surprise(t - j); z.push(f); }
      const ps = psiWeights(full, ma, h); let s = 0;
      return { mean: z.slice(y.length), se: ps.map((v) => Math.sqrt(R.s2 * (s += v * v))) };
    };
    return out;
  }
  const label = (o) => `(${o.p},${o.d},${o.q})(${o.P},${o.D},${o.Q})`;
  Lab.sarima = { fit, difference, minLength, label };
})();
