#!/usr/bin/env python3
"""Bundle the static app and local Chart.js into one network-free HTML file."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / "index.html").read_text(encoding="utf-8")
css = (ROOT / "assets/css/styles.css").read_text(encoding="utf-8")
app = (ROOT / "assets/js/app.js").read_text(encoding="utf-8")
chart = (ROOT / "vendor/chart.umd.min.js").read_text(encoding="utf-8")

# Network fonts are optional in the project build, so omit them in the offline file.
css = re.sub(r"^\s*@import\s+url\([^;]+;\s*", "\n", css, count=1)
html, css_count = re.subn(
    r'<link rel="stylesheet" href="assets/css/styles\.css">',
    lambda _: "<style>\n" + css + "\n</style>", html, count=1
)
html, chart_count = re.subn(
    r'<script defer src="vendor/chart\.umd\.min\.js"></script>',
    lambda _: "<script>\n" + chart.replace("</script", "<\\/script") + "\n</script>", html, count=1
)
html, app_count = re.subn(
    r'<script defer src="assets/js/app\.js"></script>',
    lambda _: "<script>\n" + app.replace("</script", "<\\/script") + "\n</script>", html, count=1
)
if (css_count, chart_count, app_count) != (1, 1, 1):
    raise SystemExit(f"Failed to inline dependencies: CSS={css_count}, Chart.js={chart_count}, app={app_count}")
if 'href="assets/css/styles.css"' in html or 'src="vendor/chart.umd.min.js"' in html or 'src="assets/js/app.js"' in html:
    raise SystemExit("Local dependency reference remains in the offline file")
output = ROOT / "dist/index.html"
output.write_text(html, encoding="utf-8")
print(f"Wrote {output} ({output.stat().st_size:,} bytes)")
