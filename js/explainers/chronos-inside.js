Lab.register({
  id: "chronos-inside",
  group: "Forecasting",
  title: "Inside Chronos: how a pre-trained model reads a series and returns a forecast",
  blurb: "Follow a series through Chronos step by step: divide by its average, round every value into one of 4,094 bins so the series becomes a sentence of tokens, predict the next token, and sample hundreds of futures. Then see why Chronos-Bolt, Chronos-2 and Chronos-3 switched to patches and direct quantiles, and what Chronos-3's text steering does.",
  lede: "Chronos (Amazon, 2024) took a language model, the kind that predicts the next word, and taught it to predict the next number. The trick is to turn numbers into words. Scale the series, round each value to one of a few thousand bins, and every bin becomes a token. A forecast is then just the model writing the next few tokens, many times over. The later models in the family (Chronos-Bolt, Chronos-2 and the December 2026 Chronos-3) keep the scaling but read short patches and write all the quantiles in one go. Below you run each step on a series you can change.",
  quiz: [
    ["The context's mean absolute value is 50 and one month sold 65. Chronos uses 4,094 equal bins from −15 to +15. Which token does that month become, and what value does the model “see”?", "Scaled value = 65 ÷ 50 = 1.3. Bin width = 30 ÷ 4,094 = 0.00733. Token = INT((1.3 + 15) ÷ 0.00733) = 2,224. Its centre is −15 + 2,224.5 × 0.00733 = 1.3007, which is 65.03 back in sales units. So the rounding costs about 0.05%: the bins are fine enough that the tokens barely blur the series."],
    ["Why can the original Chronos never forecast more than 15 times the context's average, and is that a problem?", "The top bin's centre is just under +15 (in units of the context's mean absolute value). Every token the model writes is one of the bins, so no forecast can go above that. A series that grows 15-fold within the horizon is very rare, so in practice the cap only bites on series that are almost all zeros with a rare huge spike. The patch-based successors (Bolt, Chronos-2, Chronos-3) output numbers directly and don't have this cap."],
    ["Why does Chronos sample many future paths instead of writing the single most likely token at each step?", "The most likely token at each step gives one path that is usually too smooth and says nothing about uncertainty. Sampling many paths from the predicted probabilities gives a spread: the 10th and 90th percentiles of the paths at each month are the forecast range. More paths give steadier percentiles but cost one model pass per path per step."],
    ["You have 50 sampled paths for the next 12 months. Is the 90th percentile of the yearly total equal to the sum of the 12 monthly 90th percentiles?", "No, it is usually smaller. Months that come out high in one path are partly offset by months that come out low, so the total spreads less than the sum of monthly extremes suggests. You can compute the total's percentiles only if you have whole paths (or a model that forecasts the total directly). Models that output per-step quantiles (Bolt, Chronos-2) lose that link, which is why Chronos-3 added an aggregation layer that forecasts the sum, maximum or minimum over the horizon itself."],
    ["Original Chronos needs one model pass per step per path. How many passes for a 12-month forecast with 20 paths, and how many for Chronos-Bolt?", "12 × 20 = 240 passes for Chronos (each pass writes one token for one path, though paths can run side by side in a batch). Chronos-Bolt writes 9 quantiles for up to 64 steps in a single pass, so a 12-month forecast needs 1. That's most of the reason Bolt is up to 250 times faster."],
    ["A planner wants to type “big promotion in March” into Chronos-3. What should you check before relying on it?", "That the gain holds on your own data: back-test past forecasts with and without the notes that were written at the time (not notes written after the fact, which leak the answer). As of December 2026 the only text-steering results are Amazon's own benchmark (fev-text) and case studies, the model learned events from synthetic series whose descriptions were right by construction, and steering sends the text to an LLM on Amazon Bedrock, so it needs AWS credentials and the note leaves your systems. Also run a range check: a promotion deeper than any in the history is still a guess (see foundation models)."],
  ],
  diy: {
    intro: "Tokenise a series and turn sampled paths into a forecast in Excel. History in A2:A37 (36 months). The real model's next-token step can't be done in a sheet, but everything around it can.",
    steps: [
      ["Scale: the mean absolute value of the context.", "=SUMPRODUCT(ABS(A2:A37))/COUNT(A2:A37)   (put it in $H$1)"],
      ["Scaled value for each month.", "=A2/$H$1"],
      ["Bin width for 4,094 bins between −15 and +15.", "=30/4094   (put it in $H$2)"],
      ["Token number (0 to 4,093) for each month.", "=MAX(0,MIN(4093,INT((B2+15)/$H$2)))"],
      ["What the model sees, back in sales units: the bin's centre times the scale.", "=(-15+(C2+0.5)*$H$2)*$H$1"],
      ["Rounding error, as a percentage.", "=(D2-A2)/A2"],
      ["Sampled paths: put one path per row (say 50 rows, F2:Q51, months in columns). The forecast for month 1 is the median and the range is the 10th to 90th percentile of its column.", "=PERCENTILE.INC(F$2:F$51,0.5)   =PERCENTILE.INC(F$2:F$51,0.1)   =PERCENTILE.INC(F$2:F$51,0.9)"],
      ["Total of each path over the year, then the 90th percentile of the totals. Compare it with the sum of the twelve monthly 90th percentiles; the sum is almost always larger.", "R2: =SUM(F2:Q2)   then =PERCENTILE.INC(R2:R51,0.9)   vs   =SUM(F54:Q54)"],
      ["Score the forecast on the months that followed with pinball loss for each quantile q (see pinball loss and CRPS).", "=IF(actual>=forecast_q, q*(actual-forecast_q), (1-q)*(forecast_q-actual))"],
    ],
  },
  deeper: [
    ["Ansari et al. (2024), Chronos: learning the language of time series, Transactions on Machine Learning Research, arXiv 2403.07815", "https://arxiv.org/abs/2403.07815", "the scaling, 4,094-bin tokeniser and sampling used in figures 1 and 2"],
    ["Ansari, Turkmen, Shchur & Stella (2024), Fast and accurate zero-shot forecasting with Chronos-Bolt and AutoGluon, AWS Machine Learning blog", "https://aws.amazon.com/blogs/machine-learning/fast-and-accurate-zero-shot-forecasting-with-chronos-bolt-and-autogluon/", "patches of 16 and direct quantiles; up to 250 times faster"],
    ["Ansari, Shchur et al. (2025), Chronos-2: from univariate to universal forecasting, arXiv 2510.15821", "https://arxiv.org/abs/2510.15821", "group attention for related series and drivers"],
    ["Amazon Science (2026), Introducing Chronos-3: steering forecasts with natural language", "https://www.amazon.science/blog/introducing-chronos-3-steering-forecasts-with-natural-language", "text steering, the aggregation layer and the fev-text results"],
    ["Chronos-3 model card (amazon/chronos-3-base), Hugging Face", "https://huggingface.co/amazon/chronos-3-base", "sizes, 103 quantiles, 32,768-step context; fine-tuning “coming soon”"],
    ["chronos-forecasting library, GitHub (amazon-science)", "https://github.com/amazon-science/chronos-forecasting", "install, Python examples for every Chronos version, text steering"],
    ["Das, Kong, Sen & Zhou (2024), A decoder-only foundation model for time-series forecasting (TimesFM), ICML 2024, arXiv 2310.10688", "https://arxiv.org/abs/2310.10688", "Google's patch-based alternative"],
    ["Murray, Artley, Ozturk et al. (2026), TimeH2O: a foundation model for time series forecasting, arXiv 2612.13597", "https://arxiv.org/abs/2612.13597", "H2O.ai's model with a known-future-inputs adapter"],
    ["Shchur, Ansari et al. (2025), fev-bench: a realistic benchmark for time series forecasting, arXiv 2509.26468", "https://arxiv.org/abs/2509.26468", "the benchmark most of these models report"],
    ["Aksu, Woo et al. (2024), GIFT-Eval: a benchmark for general time series forecasting model evaluation, arXiv 2410.10393", "https://arxiv.org/abs/2410.10393", "the other main leaderboard"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 44 L14 36 L22 40 L30 28 L38 32 L46 22"/><g stroke-opacity=".5" stroke-width="1.5"><rect x="4" y="50" width="8" height="8"/><rect x="14" y="50" width="8" height="8"/><rect x="24" y="50" width="8" height="8"/><rect x="34" y="50" width="8" height="8"/><rect x="44" y="50" width="8" height="8"/></g><path d="M50 22 L62 18 L74 24 L86 14" stroke-dasharray="3 3"/><path d="M50 22 L62 28 L74 30 L86 32" stroke-opacity=".45"/><path d="M50 22 L62 22 L74 14 L86 8" stroke-opacity=".45"/></svg>`,

  mount(root) {
    const { Plot, fmt, css, watch, rng } = Lab;
    const $ = (s) => root.querySelector(s);
    const h4 = (t) => `<h4 style="margin:0 0 6px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">${t}</h4>`;
    const two = (a, b) => `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px">${a}${b}</div>`;
    const fig = (id, t, h, al) => `<figure class="plot" style="margin:0"><div style="padding:4px 6px 0">${h4(t)}</div><canvas id="${id}" style="height:${h}px" aria-label="${al}"></canvas><figcaption id="${id}Cap"></figcaption></figure>`;
    const key = (c, t, dash, dot) => `<span style="display:inline-flex;align-items:center;gap:6px;margin-right:12px">${dot ? `<svg width="10" height="10"><circle cx="5" cy="5" r="3.5" fill="${c}"/></svg>` : `<svg width="20" height="8"><path d="M1 4 H19" stroke="${c}" stroke-width="2.4" ${dash ? 'stroke-dasharray="4 3"' : ""}/></svg>`}${t}</span>`;
    const band = (c, t) => `<span style="display:inline-flex;align-items:center;gap:6px;margin-right:12px"><i style="display:inline-block;width:16px;height:10px;background:${c}"></i>${t}</span>`;
    const mono = (s) => `<span style="font-family:var(--font-mono)">${s}</span>`;

    const SER = [["seasonal", "Seasonal"], ["trend", "Trend + season"], ["shift", "Level drop"], ["spikes", "Yearly promo spike"], ["own", "Your numbers"]];
    const BINS = [16, 64, 256, 4094];
    const nf = (v) => v.toLocaleString("en-US");
    const HZ = 12, PER = 12, LO = -15, HI = 15, WIN = 12, KNN = 40, PATCH = 16;
    let ser = "seasonal", nb = 4094, seed = 3, own = null;

    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot wide" style="margin:0 0 6px"><div style="padding:4px 6px 0">${h4("1 · Scale and round: the series becomes a sentence of tokens")}</div>
          <canvas id="f1" style="height:260px" aria-label="The context divided by its mean absolute value, with each value rounded to the centre of its bin"></canvas>
          <div class="legend" style="padding:0 8px;font-size:.82rem;color:var(--muted)">${key("var(--ink)", "Scaled history (value ÷ scale)")}${key("var(--accent)", "Bin centre the model sees", false, true)}${key("var(--line)", "Bin edges (shown when there are few bins)", true)}</div>
          <figcaption id="f1Cap"></figcaption></figure>
        ${two(`<div class="plot" style="padding:12px 14px;min-width:0">${h4("Worked out: the last month")}<div id="work1" style="font:.8rem/1.8 var(--font-mono)"></div></div>`,
          `<div class="plot" style="padding:12px 14px;min-width:0">${h4("What the model reads")}<div id="toks"></div></div>`)}
        <figure class="plot wide" style="margin:18px 0 6px"><div style="padding:4px 6px 0">${h4("2 · Predict the next token, sample it, repeat")}</div>
          <canvas id="f2" style="height:290px" aria-label="History, a few sampled future paths, the 10 to 90 percent range of all paths and their median"></canvas>
          <div class="legend" style="padding:0 8px;font-size:.82rem;color:var(--muted)">${key("var(--ink)", "History")}${key("var(--ink)", "What actually happened", false, true)}${key("var(--accent)", "Median of the paths")}${band("var(--accent-soft)", "10–90% of the paths")}${key("var(--warm)", "Five of the sampled paths")}${key("var(--violet)", "Seasonal naive", true)}</div>
          <figcaption id="f2Cap"></figcaption></figure>
        ${two(fig("f3", "Probabilities for the first forecast month", 220, "Probability of each token for the first forecast month, shown in sales units"),
          `<div class="plot" style="padding:12px 14px;min-width:0">${h4("Most likely next tokens")}<div id="top"></div><div id="sc" style="margin-top:10px"></div></div>`)}
        <figure class="plot wide" style="margin:18px 0 6px"><div style="padding:4px 6px 0">${h4("3 · From paths to quantiles, and the total for the year")}</div>
          <canvas id="f4" style="height:230px" aria-label="Histogram of the 12-month total across sampled paths, with the path-based percentiles and the sum of monthly percentiles"></canvas>
          <div class="legend" style="padding:0 8px;font-size:.82rem;color:var(--muted)">${band("var(--accent-soft)", "Totals of the sampled paths")}${key("var(--accent)", "10th / 50th / 90th percentile of the totals")}${key("var(--warm)", "Sum of the 12 monthly 10th / 90th percentiles", true)}</div>
          <figcaption id="f4Cap"></figcaption></figure>
        <div class="plot" style="padding:12px 14px">${h4("Cost of one forecast")}<div id="cost"></div></div>`,
      panel: `
        <h4 style="margin:0">Your series</h4>
        <div class="ctrl"><div class="seg" id="ss" style="flex-wrap:wrap;grid-auto-flow:row;grid-template-columns:repeat(auto-fit,minmax(96px,1fr))">${SER.map(([k, n]) => `<button type="button" data-s="${k}" aria-pressed="${k === ser}">${n}</button>`).join("")}</div></div>
        <div class="ctrl" id="ownBox" hidden><label for="own">Paste monthly numbers (at least 13), oldest first</label><textarea id="own" rows="4" style="width:100%;font:.8rem var(--font-mono)" spellcheck="false"></textarea><p class="hint" id="ownMsg" style="margin:0"></p></div>
        <div class="ctrl"><label for="ctx">Context it reads (months) <output id="ctxV"></output></label><input type="range" id="ctx" min="12" max="48" step="1" value="36"></div>
        <h4 style="margin:10px 0 0">1 · Tokeniser</h4>
        <div class="ctrl"><label>Number of bins between −15 and +15</label><div class="seg" id="bb">${BINS.map((b) => `<button type="button" data-b="${b}" aria-pressed="${b === nb}">${nf(b)}</button>`).join("")}</div></div>
        <p class="hint" style="margin:0">Chronos uses 4,094. Pick 16 or 64 to see what coarse rounding does.</p>
        <h4 style="margin:10px 0 0">2 · Sampling</h4>
        <div class="ctrl"><label for="np">Sampled paths <output id="npV"></output></label><input type="range" id="np" min="5" max="200" step="5" value="50"></div>
        <div class="readouts" id="ro"></div>
        <div class="btns"><button class="btn" id="resamp" type="button">Sample again</button><button class="btn" id="resim" type="button">New data</button><button class="btn" id="reset" type="button">Reset</button></div>
        <p class="hint" style="margin:6px 0 0">The next-token step here is a stand-in: it looks up the 40 most similar 12-month shapes in a library of 120 simulated series. The real model is a trained transformer, but it is used in exactly this way. To run the real one on your own numbers, load it in the <a href="#forecast-lab">forecast lab</a>.</p>`,
      notes: `
        <section>
          <h2>The four steps, in plain words</h2>
          <ol>
            <li><b>Scale.</b> Divide every value in the context by the context's mean absolute value. An item selling 5 a month and one selling 5,000 now look alike, so patterns learned on one apply to the other. Chronos doesn't subtract the mean, so zero stays zero, which matters for sales.</li>
            <li><b>Round into bins (quantise).</b> Split −15 to +15 into 4,094 equal bins of width 0.0073 and replace each scaled value with its bin's number. Two more tokens (padding and end of sequence) make a vocabulary of 4,096 “words”. Your 36 months are now a 36-word sentence. Figure 1 shows how little this loses at 4,094 bins, and how much at 16.</li>
            <li><b>Predict the next token.</b> A language model (Chronos uses Google's T5 design, from 8 million to 710 million parameters) reads the sentence and gives a probability for each of the 4,094 possible next tokens. It was trained on a large collection of public series (energy, transport, retail, weather and more) plus synthetic ones, with the same loss a chatbot uses for words. It knows nothing about numbers being close to each other; it learned that from data, which is why the probabilities in figure 2 come out as smooth humps.</li>
            <li><b>Sample and repeat.</b> Draw one token at random from those probabilities, add it to the sentence and predict again, 12 times for 12 months. That's one path. Do it 20 times (the default) or more, turn the tokens back into numbers (bin centre × scale) and read off the median and percentiles at each month.</li>
          </ol>
          <p>For how the network reads the tokens, see <a href="#attention">attention</a> and <a href="#transformer">the transformer block</a>; sampling works as it does for words in <a href="#llm-sampling-rag">how chatbots sample words</a>. For where these models fit next to ETS, ARIMA and LightGBM, and the range check for planned prices and promotions, see <a href="#foundation-models">foundation models for forecasting</a>.</p>
        </section>
        <section>
          <h2>The Chronos family, and what changed each time</h2>
          <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.86rem">
            <tr>${["Model", "Released", "Reads the series as", "Writes the forecast as", "Sizes", "New in this version"].map((t) => `<th style="text-align:left;padding:6px;border-bottom:1px solid var(--line);font-weight:500;color:var(--muted)">${t}</th>`).join("")}</tr>
            ${[
              ["Chronos", "Mar 2024", "One token per value (4,096-token vocabulary)", "Sampled paths, one token at a time", "8M–710M", "The idea: forecasting as next-word prediction"],
              ["Chronos-Bolt", "Nov 2024", "Patches of 16 values", "9 quantiles (10%…90%) for up to 64 steps in one pass", "9M–205M", "Up to 250× faster and 20× less memory; more accurate than the original at the same size"],
              ["Chronos-2", "Oct 2025", "Patches; one model reads related series and drivers together (group attention)", "21 quantiles", "28M, 120M", "Drivers known in advance (price, holidays), past-only drivers, groups of series; 8,192-step context; can be fine-tuned"],
              ["Chronos-3", "Dec 2026", "Patches, plus text statements as extra tokens and event markers on the steps they mention", "103 quantiles (0.1%…99.9%) that can't cross; or the sum, max or min over the horizon", "25M–1.5B", "Text steering; aggregation layer; 32,768-step context. Even the smallest beats Chronos-2 on Amazon's benchmarks. Fine-tuning not released yet"],
            ].map((r) => `<tr>${r.map((c, i) => `<td style="padding:6px;border-bottom:1px solid var(--grid);vertical-align:top">${i ? c : `<b>${c}</b>`}</td>`).join("")}</tr>`).join("")}
          </table></div>
          <p><b>Why switch to patches and quantiles?</b> Figure 2's sampling is slow: one model pass per month per path, and the percentiles wobble unless you draw many paths. Reading 16 values as one token cuts the sentence length 16-fold, and writing the quantiles directly needs one pass for the whole horizon (see the cost box under figure 3). The catch is the one in figure 3: with only per-month quantiles you no longer have whole paths, so you can't get the quantiles of a total by adding them up. Chronos-3's aggregation layer answers “how much over the next 12 months?” directly; Amazon reports up to 30% lower error on fev-bench than combining per-step forecasts. This matters for lead-time demand, where safety stock depends on the total over the lead time (see <a href="#lead-time-error">lead-time error</a> and <a href="#reorder-point">reorder point</a>).</p>
          <p><b>Same idea, other makers.</b> Google's TimesFM reads patches of 32 and writes patches of 128. TiRex uses a recurrent xLSTM instead of a transformer. H2O.ai's TimeH2O (December 2026) is trained on real series plus synthetic ones with knock-on effects between series, writes spans of quantiles, and has an add-on for known-future inputs such as planned promotions. It reported first place on fev-bench (50.8% skill) as of October 2026, before Chronos-3 was out; Chronos-3 Large reports 53.5 on its own run. Both are the makers' own numbers on leaderboard snapshots from different dates, so treat them as a shortlist, not a verdict.</p>
        </section>
        <section>
          <h2>Chronos-3's text steering</h2>
          <p>A pre-trained model can only extend what the history shows. A planner often knows something the history doesn't: the store is closed for a refit next week, traffic moves back to this data centre on Thursday, Easter falls in a different week. Chronos-3 can take that as text, in two steps:</p>
          <ol>
            <li><b>Translate.</b> An LLM (Claude on Amazon Bedrock in Amazon's code) rewrites the note into short statements from a fixed set of templates, tied to the forecast steps they affect: in spirit, “a drop to near zero from step 6 to step 7”.</li>
            <li><b>Read.</b> A frozen text encoder (Qwen3-Embedding-0.6B) turns each statement into tokens that go in front of the series tokens, and a 0/1 marker flags the steps each statement refers to. The forecaster reads both.</li>
          </ol>
          <p>It learned what statements mean from synthetic series with spikes, level shifts and trends added, each paired with a template sentence that describes it correctly by construction (no public set of series with written notes exists). Amazon's results:</p>
          <ul>
            <li>On fev-text, their new benchmark (515 forecasts, 44 tasks, 7 kinds of scenario), adding the text cut forecast error by about 30% on average.</li>
            <li>Case studies: 53% lower error on Austrian electricity load around Easter Monday, 79% on a simulated new supermarket's soft opening, 92% on a simulated cloud-traffic move.</li>
            <li>Against asking the LLM to revise the forecast itself: a skill score of 59.1 for Chronos-3 with Claude Opus 5.5 translating, against 62.1 for Opus revising and 61.7 for Opus forecasting directly. So slightly less accurate, but about 12 times faster (under 10 seconds against about 100) and about $27 per 1,000 forecasts against about $1,120 on Bedrock's December 2026 prices.</li>
          </ul>
          <p><b>What to keep in mind (as of 20 December 2026):</b></p>
          <ul>
            <li>No independent test of text steering has been published yet. fev-text and the case studies are Amazon's own, and two of the three cases are simulated.</li>
            <li>Real planner notes are vaguer than templates (“big promo in March”). How well the translation step handles them on your data is unknown until you back-test it with notes written at the time. Notes written later leak the answer.</li>
            <li>The note goes to an LLM on Bedrock, so you need AWS credentials and the text leaves your systems.</li>
            <li>Fine-tuning Chronos-3 on your own data is not released (“coming soon” on the model card). Chronos-2 can be fine-tuned today.</li>
            <li>A note doesn't fix covariate novelty. A promotion deeper than any in the history is still a guess; see the range check on <a href="#foundation-models">foundation models</a>.</li>
          </ul>
        </section>
        <section>
          <h2>Running it yourself</h2>
          <p>The models are free to download (Apache 2.0). The smaller sizes run on an ordinary laptop CPU; Chronos-3 Base and Large need a GPU. This is the call from the library's own README, for a table with one row per series per date:</p>
          <div id="code"></div>
          <p>Before switching, back-test it against seasonal naive and ETS on several past origins (see <a href="#backtesting">backtesting</a>) and score the quantiles with <a href="#pinball-crps">pinball loss</a>.</p>
        </section>
        <section>
          <h2>Try this</h2>
          <ol>
            <li>Set the bins to 16. Each bin is 1.9 scale units wide, so a seasonal series collapses to two or three levels. The model would be forecasting a staircase. Go back to 4,094 and the dots sit on the line.</li>
            <li>Choose “Yearly promo spike”. The sampled paths put the spike in the right month, because the last 12 months look like library windows that were followed by a spike. The probabilities for month 1 aren't a neat bell curve either: they have shoulders and small side humps where similar windows disagree. A model that gives one number per step would average those away.</li>
            <li>Set paths to 5 and press “Sample again” a few times. The 10–90% band jumps around. At 200 paths it settles, at 40 times the cost.</li>
            <li>In figure 3, compare the two 90% lines. Adding up the monthly 90th percentiles overstates the yearly total's 90th percentile, because high and low months partly cancel within a path.</li>
            <li>Choose “Level drop” and cut the context to 12 months. The scale now reflects only the new level, and the forecast follows it.</li>
          </ol>
        </section>`,
    });

    $("#code").innerHTML = Lab.code.block({
      py: `# pip install "chronos-forecasting>=3.0"
import pandas as pd
from chronos import Chronos3Pipeline

pipeline = Chronos3Pipeline.from_pretrained("amazon/chronos-3-small", device_map="cpu")

# one row per series per month: columns id, timestamp, target
context_df = pd.read_csv("sales.csv", parse_dates=["timestamp"])

pred_df = pipeline.predict_df(
    context_df,
    prediction_length=12,
    quantile_levels=[0.1, 0.5, 0.9],
    id_column="id",
    timestamp_column="timestamp",
    target="target",
)

# the 12-month total directly, instead of adding up monthly quantiles
total_df = pipeline.predict_df(context_df, prediction_length=12,
                               id_column="id", aggregation="sum")`,
    }, { only: ["py"], note: "Chronos is a Python library. From R, call it through the reticulate package; from Excel, run it in Python and paste the quantiles back." });

    // ---------------- Library of simulated series (stands in for the pre-training data)
    const NLIB = 120, LEN = 72;
    let LIBW = null, LIBN = null, NW = 0;
    function libSeries(r, kind) {
      const out = [], L = 20 + 200 * r(), amp = kind === "flat" ? 0.05 * r() : 0.15 + 0.4 * r(), ph = Math.floor(r() * PER);
      const g = kind === "trend" ? 0.004 + 0.014 * r() : (r() - 0.5) * 0.006, nz = 0.04 + 0.12 * r();
      const shiftAt = kind === "shift" ? Math.floor(LEN * (0.3 + 0.5 * r())) : -1, shiftBy = 0.5 + 0.9 * r();
      const spk = kind === "spikes" ? 0.6 + 1.2 * r() : 0, spkAt = Math.floor(r() * PER);
      for (let t = 0; t < LEN; t++) {
        const lvl = L * (1 + g * t) * (shiftAt >= 0 && t >= shiftAt ? shiftBy : 1);
        const sp = spk && t % PER === spkAt ? 1 + spk : 1;
        out.push(Math.max(0, lvl * (1 + amp * Math.sin((2 * Math.PI * (t + ph)) / PER)) * sp * (1 + nz * r.normal())));
      }
      return out;
    }
    function buildLib() {
      const r = rng(211), kinds = ["seasonal", "seasonal", "seasonal", "trend", "trend", "flat", "shift", "spikes", "spikes"];
      const per = LEN - WIN; NW = NLIB * per;
      LIBW = new Float32Array(NW * WIN); LIBN = new Float32Array(NW);
      let w = 0;
      for (let i = 0; i < NLIB; i++) {
        const S = libSeries(r, kinds[Math.floor(r() * kinds.length)]);
        for (let a = 0; a < per; a++, w++) {
          let m = 0; for (let k = 0; k < WIN; k++) m += Math.abs(S[a + k]);
          m = m / WIN || 1;
          for (let k = 0; k < WIN; k++) LIBW[w * WIN + k] = S[a + k] / m;
          LIBN[w] = S[a + WIN] / m;
        }
      }
    }

    // ---------------- Your series
    function target() {
      if (ser === "own" && own) return { y: own.slice(), fut: null, n: own.length };
      const r = rng(seed * 11 + 5), n = 48, all = [];
      for (let t = 0; t < n + HZ; t++) {
        let v;
        if (ser === "trend") v = 80 * (1 + 0.015 * t) * (1 + 0.22 * Math.sin((2 * Math.PI * (t + 2)) / PER));
        else if (ser === "shift") v = 140 * (t >= n - 10 ? 0.6 : 1) * (1 + 0.25 * Math.sin((2 * Math.PI * (t + 2)) / PER));
        else if (ser === "spikes") v = 90 * (1 + 0.1 * Math.sin((2 * Math.PI * t) / PER)) * (t % PER === 10 ? 2.4 : 1);
        else v = 120 * (1 + 0.32 * Math.sin((2 * Math.PI * (t + 2)) / PER));
        all.push(Math.max(0, v * (1 + 0.07 * r.normal())));
      }
      return { y: all.slice(0, n), fut: all.slice(n), n };
    }

    // ---------------- Tokeniser
    const width = () => (HI - LO) / nb;
    const tok = (z) => Math.max(0, Math.min(nb - 1, Math.floor((z - LO) / width())));
    const cen = (id) => LO + (id + 0.5) * width();

    // ---------------- Next-token stand-in: nearest 12-month shapes in the library
    function neighbours(zs) {
      const u = zs.slice(-WIN); let m = 0; for (const v of u) m += Math.abs(v); m = m / WIN || 1e-6;
      const un = u.map((v) => v / m), best = []; let worst = Infinity;
      for (let w = 0; w < NW; w++) {
        let d = 0; const o = w * WIN;
        for (let k = 0; k < WIN; k++) { const e = LIBW[o + k] - un[k]; d += e * e; if (d >= worst) break; }
        if (d < worst || best.length < KNN) {
          best.push({ d, w }); best.sort((a, b) => a.d - b.d); if (best.length > KNN) best.pop();
          worst = best.length === KNN ? best[KNN - 1].d : Infinity;
        }
      }
      const dm = best[Math.floor(best.length / 2)].d || 1e-6;
      const wt = best.map((b) => Math.exp(-b.d / dm)), sw = wt.reduce((s, v) => s + v, 0);
      return { m, cand: best.map((b, i) => ({ v: LIBN[b.w] * m, p: wt[i] / sw })), sd: 0.06 * m };
    }
    function probs(nb0) { // probability of every token, from a kernel around each candidate
      const P = new Float64Array(nb);
      for (const c of nb0.cand) {
        const lo = tok(c.v - 4 * nb0.sd), hi = tok(c.v + 4 * nb0.sd);
        for (let i = lo; i <= hi; i++) { const e = (cen(i) - c.v) / nb0.sd; P[i] += c.p * Math.exp(-0.5 * e * e); }
      }
      let s = 0; for (let i = 0; i < nb; i++) s += P[i];
      if (s > 0) for (let i = 0; i < nb; i++) P[i] /= s;
      return P;
    }
    function sampleTok(nb0, r) {
      let u = r(), k = 0; while (k < nb0.cand.length - 1 && u > nb0.cand[k].p) { u -= nb0.cand[k].p; k++; }
      return tok(nb0.cand[k].v + nb0.sd * r.normal());
    }

    // ---------------- Compute (cached)
    let R = null, rkey = "", sampSeed = 1;
    const P = () => ({ C: +$("#ctx").value, N: +$("#np").value });
    function compute() {
      const p = P(), T = target(), C = Math.min(p.C, T.n), k = `${ser}|${seed}|${C}|${nb}|${p.N}|${sampSeed}|${own ? own.join(",") : ""}`;
      if (k === rkey && R) return R;
      const ctx = T.y.slice(-C), s = ctx.reduce((a, v) => a + Math.abs(v), 0) / C || 1;
      const z = ctx.map((v) => v / s), ids = z.map(tok), seen = ids.map(cen);
      const first = neighbours(seen), P1 = probs(first);
      const r = rng(sampSeed * 7919 + seed), paths = [];
      for (let j = 0; j < p.N; j++) {
        const zs = seen.slice(), out = [];
        for (let h = 0; h < HZ; h++) {
          const nbh = h === 0 ? first : neighbours(zs);
          const id = sampleTok(nbh, r); zs.push(cen(id)); out.push(Math.max(0, cen(id) * s));
        }
        paths.push(out);
      }
      const q = (arr, pr) => { const a = arr.slice().sort((x, y) => x - y), i = pr * (a.length - 1), lo = Math.floor(i); return a[lo] + (a[Math.min(lo + 1, a.length - 1)] - a[lo]) * (i - lo); };
      const Q = [0.1, 0.5, 0.9].map((pr) => Array.from({ length: HZ }, (_, h) => q(paths.map((pt) => pt[h]), pr)));
      const tot = paths.map((pt) => pt.reduce((a, v) => a + v, 0));
      const TQ = [0.1, 0.5, 0.9].map((pr) => q(tot, pr)), SQ = Q.map((row) => row.reduce((a, v) => a + v, 0));
      const sn = Array.from({ length: HZ }, (_, h) => T.y[T.n - PER + (h % PER)] ?? T.y[T.n - 1]);
      let sc = null;
      if (T.fut) {
        let d = 0, c = 0; for (let t = PER; t < T.n; t++) { d += Math.abs(T.y[t] - T.y[t - PER]); c++; }
        const scale = d / c || 1, mae = (f) => T.fut.reduce((a, v, h) => a + Math.abs(v - f[h]), 0) / HZ / scale;
        sc = { med: mae(Q[1]), sn: mae(sn), cover: T.fut.filter((v, h) => v >= Q[0][h] - 1e-9 && v <= Q[2][h] + 1e-9).length, tot: T.fut.reduce((a, v) => a + v, 0) };
      }
      rkey = k;
      R = { T, C, s, ctx, z, ids, seen, P1, first, paths, Q, tot, TQ, SQ, sn, sc };
      return R;
    }

    // ---------------- Drawing
    let P1p, P2p, P3p, P4p;
    function fill(plot, xs, lo, hi, color) {
      plot.clip((g) => { g.fillStyle = color; g.beginPath(); xs.forEach((x, i) => (i ? g.lineTo(plot.sx(x), plot.sy(hi[i])) : g.moveTo(plot.sx(x), plot.sy(hi[i])))); for (let i = xs.length - 1; i >= 0; i--) g.lineTo(plot.sx(xs[i]), plot.sy(lo[i])); g.closePath(); g.fill(); });
    }
    const vline = (plot, x, color, dash, w = 1.5) => plot.clip((g) => { g.strokeStyle = color; g.lineWidth = w; if (dash) g.setLineDash(dash); g.beginPath(); g.moveTo(plot.sx(x), plot.pad.t); g.lineTo(plot.sx(x), plot.h - plot.pad.b); g.stroke(); });
    const hline = (plot, y, color, dash) => plot.clip((g) => { g.strokeStyle = color; g.lineWidth = 1; if (dash) g.setLineDash(dash); g.beginPath(); g.moveTo(plot.pad.l, plot.sy(y)); g.lineTo(plot.w - plot.pad.r, plot.sy(y)); g.stroke(); });
    const bars = (plot, xs, ys, wpx, color) => plot.clip((g) => { g.fillStyle = color; xs.forEach((x, i) => { if (ys[i] > 0) { const y0 = plot.sy(0), y1 = plot.sy(ys[i]); g.fillRect(plot.sx(x) - wpx / 2, y1, wpx, y0 - y1); } }); });

    function draw(resize) {
      const p = P(), D = compute(), { T, C, s } = D;
      $("#ctx").max = String(Math.max(12, T.n)); $("#ctxV").textContent = C; $("#npV").textContent = p.N;

      // figure 1: scaled context and bin centres
      if (!P1p || resize) P1p = new Plot($("#f1"), { pad: { l: 46, r: 14, t: 14, b: 32 } });
      const xs1 = D.z.map((_, i) => i + 1), zlo = Math.min(0, ...D.z, ...D.seen), zhi = Math.max(...D.z, ...D.seen);
      const padz = Math.max(0.15, (zhi - zlo) * 0.1);
      P1p.x = [0.5, C + 0.5]; P1p.y = [Math.max(LO, zlo - padz), Math.min(HI, zhi + padz)]; P1p.clear();
      P1p.axes({ xLabel: "month of the context", yFormat: (v) => fmt(v, 2) });
      if (nb <= 256) { const w = width(); for (let e = LO + Math.ceil((P1p.y[0] - LO) / w) * w; e <= P1p.y[1]; e += w) hline(P1p, e, css("--line"), [3, 3]); }
      P1p.path(xs1, D.z, css("--ink"), 1.8);
      D.seen.forEach((v, i) => P1p.dot(xs1[i], v, 3.2, css("--accent")));
      const err = D.ctx.map((v, i) => Math.abs(D.seen[i] * s - v)), merr = err.reduce((a, v) => a + v, 0) / C, mpe = (100 * merr) / s;
      $("#f1Cap").innerHTML = `The last ${C} months divided by their mean absolute value (${fmt(s, 1)}). Each value is replaced by the centre of the bin it falls in. With ${nf(nb)} bins each bin is ${fmt(width(), 4)} scale units wide, so the average rounding error is ${fmt(merr, 2)} units of sales (${fmt(mpe, 2)}% of the scale).${nb <= 64 ? " That's coarse enough to flatten the season into steps." : ""}`;

      const L = C - 1, x = D.ctx[L], zz = D.z[L], id = D.ids[L], back = D.seen[L] * s;
      $("#work1").innerHTML = `scale = mean |x| over ${C} months = <b>${fmt(s, 2)}</b><br>last month x = ${fmt(x, 2)}<br>scaled z = ${fmt(x, 2)} ÷ ${fmt(s, 2)} = <b>${fmt(zz, 4)}</b><br>bin width = 30 ÷ ${nf(nb)} = ${fmt(width(), 5)}<br>token = INT((${fmt(zz, 4)} + 15) ÷ ${fmt(width(), 5)}) = <b>${id}</b><br>centre = −15 + (${id} + 0.5) × ${fmt(width(), 5)} = ${fmt(D.seen[L], 4)}<br>back in sales = ${fmt(D.seen[L], 4)} × ${fmt(s, 2)} = <b>${fmt(back, 2)}</b> (error ${fmt(back - x, 2)})`;
      const last = D.ids.slice(-8);
      $("#toks").innerHTML = `<p style="margin:0 0 8px;font-size:.88rem">Original Chronos: one token per month, ${C} tokens. The last eight:</p>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px">${last.map((t) => `<span class="pill idle" style="font-family:var(--font-mono)">${t}</span>`).join("")}</div>
        <div class="readouts"><div class="ro"><b>Chronos (one value per token)</b><span class="num">${C} tokens</span></div><div class="ro"><b>Chronos-Bolt (patches of ${PATCH})</b><span class="num">${Math.ceil(C / PATCH)} patch${Math.ceil(C / PATCH) > 1 ? "es" : ""}</span></div><div class="ro"><b>Distinct tokens used</b><span class="num">${new Set(D.ids).size} of ${nf(nb)}</span></div></div>
        <p class="hint" style="margin:8px 0 0">A patch keeps the exact values (no rounding) and the model turns all ${PATCH} into one vector. Short series are padded at the start.</p>`;

      // figure 2: paths and fan
      if (!P2p || resize) P2p = new Plot($("#f2"), { pad: { l: 46, r: 14, t: 14, b: 32 } });
      const n = T.n, show = Math.min(n, Math.max(C, 24)), x0 = n - show;
      const xsH = Array.from({ length: show }, (_, i) => x0 + i + 1), xsF = Array.from({ length: HZ }, (_, h) => n + h + 1);
      const yall = [...T.y.slice(x0), ...D.Q[2], ...(T.fut || []), ...D.paths.slice(0, 5).flat()];
      P2p.x = [x0 + 0.5, n + HZ + 0.5]; P2p.y = [0, Math.max(...yall) * 1.08 || 1]; P2p.clear();
      P2p.axes({ xLabel: "month", yFormat: (v) => fmt(v, 0) });
      vline(P2p, n + 0.5, css("--muted"), [4, 4]);
      const lastY = T.y[n - 1];
      fill(P2p, [n, ...xsF], [lastY, ...D.Q[0]], [lastY, ...D.Q[2]], css("--accent-soft"));
      D.paths.slice(0, 5).forEach((pt) => P2p.path([n, ...xsF], [lastY, ...pt], css("--warm"), 1.2, null, 0.7));
      P2p.path(xsH, T.y.slice(x0), css("--ink"), 1.6);
      P2p.path([n, ...xsF], [lastY, ...D.sn], css("--violet"), 1.4, [5, 4]);
      P2p.path([n, ...xsF], [lastY, ...D.Q[1]], css("--accent"), 2.4);
      if (T.fut) T.fut.forEach((v, h) => P2p.dot(xsF[h], v, 3, css("--ink")));
      $("#f2Cap").innerHTML = `${p.N} paths, each written one month at a time: predict the probabilities, draw a token, add it to the sentence, predict again. That is ${HZ} × ${p.N} = ${fmt(HZ * p.N, 0)} model passes. The band is the 10th to 90th percentile of the paths at each month; the blue line is their median.`;

      // figure 3: next-token probabilities
      if (!P3p || resize) P3p = new Plot($("#f3"), { pad: { l: 42, r: 10, t: 10, b: 30 } });
      const pts = []; for (let i = 0; i < nb; i++) if (D.P1[i] > 1e-6) pts.push(i);
      const lo3 = cen(pts[0]) * s, hi3 = cen(pts[pts.length - 1]) * s, sp3 = Math.max(hi3 - lo3, s * 0.2);
      const pmax = Math.max(...pts.map((i) => D.P1[i]));
      P3p.x = [lo3 - sp3 * 0.08, hi3 + sp3 * 0.08]; P3p.y = [0, pmax * 1.12]; P3p.clear();
      P3p.axes({ xLabel: "next month's sales (bin centre × scale)", yFormat: (v) => `${(100 * v).toFixed(pmax < 0.01 ? 2 : pmax < 0.1 ? 1 : 0)}%`, xFormat: (v) => fmt(v, 0) });
      const wpx = Math.max(1, Math.min(18, (P3p.iw * width() * s) / (P3p.x[1] - P3p.x[0]) - 1));
      bars(P3p, pts.map((i) => cen(i) * s), pts.map((i) => D.P1[i]), wpx, css("--accent"));
      if (T.fut) vline(P3p, T.fut[0], css("--ink"), [4, 3]);
      $("#f3Cap").innerHTML = `Each bar is one token's probability for month ${n + 1}. ${nb === 4094 ? `With 4,094 bins each one is only ${fmt(width() * s, 2)} units of sales wide, so the probabilities are spread thinly over ${pts.length} tokens.` : `${pts.length} tokens have a non-zero chance.`}${T.fut ? " The dashed line is what actually happened." : ""}`;
      const top = pts.slice().sort((a, b) => D.P1[b] - D.P1[a]).slice(0, 3);
      $("#top").innerHTML = `<div class="readouts">${top.map((i) => `<div class="ro"><b>Token ${i} (≈ ${fmt(cen(i) * s, 1)})</b><span class="num">${(100 * D.P1[i]).toFixed(2)}%</span></div>`).join("")}</div>
        <p class="hint" style="margin:8px 0 0">A sample is one draw from these probabilities. Taking the single most likely token every month would give one smooth path and no range.</p>`;
      $("#sc").innerHTML = D.sc ? `<div class="readouts"><div class="ro"><b>MASE, median of the paths</b><span class="pill ${D.sc.med <= D.sc.sn ? "ok" : "idle"}">${fmt(D.sc.med, 2)}</span></div><div class="ro"><b>MASE, seasonal naive</b><span class="pill ${D.sc.sn < D.sc.med ? "ok" : "idle"}">${fmt(D.sc.sn, 2)}</span></div><div class="ro"><b>Actuals inside 10–90%</b><span class="num">${D.sc.cover} of ${HZ}</span></div></div>` : `<p class="hint" style="margin:0">Your own numbers have no future to score against. Hold back the last 12 months yourself to test it.</p>`;

      // figure 4: totals
      if (!P4p || resize) P4p = new Plot($("#f4"), { pad: { l: 42, r: 14, t: 10, b: 30 } });
      const tlo = Math.min(...D.tot, D.SQ[0]), thi = Math.max(...D.tot, D.SQ[2]), tsp = thi - tlo || 1, NB = 24, bw = (tsp * 1.1) / NB, b0 = tlo - tsp * 0.05;
      const hist = Array(NB).fill(0); D.tot.forEach((v) => { hist[Math.min(NB - 1, Math.max(0, Math.floor((v - b0) / bw)))]++; });
      P4p.x = [b0, b0 + NB * bw]; P4p.y = [0, Math.max(...hist) * 1.15]; P4p.clear();
      P4p.axes({ xLabel: "total over the 12 months", yFormat: (v) => fmt(v, 0), xFormat: (v) => fmt(v, 0) });
      bars(P4p, hist.map((_, i) => b0 + (i + 0.5) * bw), hist, Math.max(1, (P4p.iw / NB) - 2), css("--accent-soft"));
      D.TQ.forEach((v, i) => vline(P4p, v, css("--accent"), null, i === 1 ? 2.4 : 1.8));
      [D.SQ[0], D.SQ[2]].forEach((v) => vline(P4p, v, css("--warm"), [5, 4], 2));
      if (D.sc) vline(P4p, D.sc.tot, css("--ink"), [2, 3]);
      const over = (100 * (D.SQ[2] - D.TQ[1])) / (D.TQ[2] - D.TQ[1] || 1) - 100;
      $("#f4Cap").innerHTML = `Add up each path to get ${p.N} possible yearly totals. Their 90th percentile is <b>${fmt(D.TQ[2], 0)}</b>. Adding the twelve monthly 90th percentiles instead gives <b>${fmt(D.SQ[2], 0)}</b>, so the cushion above the median (${fmt(D.TQ[1], 0)}) comes out ${fmt(over, 0)}% bigger than it should. At the low end it's ${fmt(D.SQ[0], 0)} against ${fmt(D.TQ[0], 0)}.${D.sc ? ` The dotted line is the actual total, ${fmt(D.sc.tot, 0)}.` : ""}`;

      const passes = HZ * p.N;
      $("#cost").innerHTML = `<div class="readouts"><div class="ro"><b>Chronos: one pass per month per path</b><span class="num">${HZ} × ${p.N} = ${fmt(passes, 0)} passes</span></div><div class="ro"><b>Chronos-Bolt / Chronos-2 / Chronos-3: quantiles for the whole horizon at once</b><span class="num">1 pass</span></div><div class="ro"><b>Totals over the horizon</b><span class="num">Chronos: from the paths · Bolt, Chronos-2: not available · Chronos-3: aggregation layer</span></div></div>`;

      $("#ro").innerHTML = `<div class="ro"><b>Scale (mean |x|)</b><span class="num">${fmt(s, 1)}</span></div><div class="ro"><b>Month ${n + 1}: 10% / 50% / 90%</b><span class="num">${fmt(D.Q[0][0], 0)} / ${fmt(D.Q[1][0], 0)} / ${fmt(D.Q[2][0], 0)}</span></div><div class="ro"><b>Year total, 90% (paths vs summed)</b><span class="num">${fmt(D.TQ[2], 0)} vs ${fmt(D.SQ[2], 0)}</span></div>`;
    }

    buildLib();
    const seg = (id, attr, set) => $(id).addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; set(b.dataset[attr]); $(id).querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); });
    function parseOwn() {
      const v = $("#own").value.split(/[\s,;\t]+/).map((t) => t.replace(/[^0-9.\-]/g, "")).filter((t) => t !== "").map(Number).filter((x) => isFinite(x));
      if (v.length < 13) { $("#ownMsg").textContent = `Found ${v.length} numbers; need at least 13. Showing the seasonal example until then.`; own = null; return; }
      const cut = v.slice(-240);
      $("#ownMsg").textContent = `Using ${cut.length} months${v.length > 240 ? " (the last 240)" : ""}.`;
      own = cut;
    }
    seg("#ss", "s", (v) => {
      ser = v; $("#ownBox").hidden = v !== "own";
      if (v === "own") { if (!$("#own").value.trim()) $("#own").value = target().y.map((x) => Math.round(x)).join(", "); parseOwn(); }
      draw(false);
    });
    seg("#bb", "b", (v) => { nb = +v; draw(false); });
    $("#own").addEventListener("input", () => { parseOwn(); draw(false); });
    $("#ctx").addEventListener("change", () => draw(false));
    $("#ctx").addEventListener("input", () => { $("#ctxV").textContent = $("#ctx").value; });
    $("#np").addEventListener("change", () => draw(false));
    $("#np").addEventListener("input", () => { $("#npV").textContent = $("#np").value; });
    $("#resamp").addEventListener("click", () => { sampSeed++; draw(false); });
    $("#resim").addEventListener("click", () => { seed++; draw(false); });
    $("#reset").addEventListener("click", () => {
      root.querySelectorAll("input[type=range]").forEach((e) => (e.value = e.defaultValue)); seed = 3; sampSeed = 1; ser = "seasonal"; nb = 4094; $("#ownBox").hidden = true;
      [["#ss", "s", ser], ["#bb", "b", String(nb)]].forEach(([id, a, v]) => $(id).querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x.dataset[a] === v)));
      draw(false);
    });
    return watch([$("#f1"), $("#f2"), $("#f3"), $("#f4")], (resize) => draw(resize));
  },
});
