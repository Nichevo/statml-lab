# Joins the source files and the sample into one self-contained page: ../model-explainer.html
from pathlib import Path

here = Path(__file__).resolve().parent
read = lambda p: p.read_text(encoding="utf-8")
page = read(here / "src/page.html")
parts = {
    "STYLE": read(here / "src/style.css"),
    "SAMPLE": read(here.parent / "sample-model-output.csv"),
    "ENGINE": read(here / "src/engine.js"),
    "UI": read(here / "src/ui.js"),
}
for name, text in parts.items():
    assert "</script" not in text.lower(), name
    page = page.replace("/*" + name + "*/", text, 1)
(here.parent / "model-explainer.html").write_text(page, encoding="utf-8")
print(len(page) // 1024, "KB")
