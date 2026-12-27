// Makes ../model-explainer-example.html: the tool with the sample file already explained and a guided tour on top.
// Run build.py first. No model is run: the numbers come from ../sample-model-output.csv.
const fs = require("fs"), path = require("path"), at = (f) => path.join(__dirname, f), { E, cfgOf } = require("./t.js");
const T = E.parseCSV(fs.readFileSync(at("../sample-model-output.csv"), "utf8")), R = E.run(T, cfgOf(T).cfg);
R.file = "Example data";
let page = fs.readFileSync(at("../model-explainer.html"), "utf8");
const put = (find, text) => { const i = page.lastIndexOf(find); if (i < 0) throw new Error("Not found: " + find); page = page.slice(0, i) + text + page.slice(i + find.length); };
put('<script id="saved" type="application/json"></script>', '<script id="saved" type="application/json">' + JSON.stringify(R).replace(/</g, "\\u003c") + "</script>");
put("</body>", fs.readFileSync(at("src/tour.html"), "utf8") + "</body>");
page = page.replace(/<title>[^<]*<\/title>/, "<title>Forecast explainer: example</title>");
fs.writeFileSync(at("../model-explainer-example.html"), page);
console.log(Math.round(page.length / 1024) + " KB");
