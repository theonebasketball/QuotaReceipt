"""Build and verify the downloadable HTML with the Python standard library."""

import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "src"
OUTPUTS = (ROOT / "QuotaReceipt.html", ROOT / "docs" / "index.html")
# Classic scripts share a scope so the downloaded file works without a server.
# The controller declares the state before any event handlers are installed.
SCRIPTS = ("engine.js", "i18n.js", "app.js", "examples.js", "chart.js", "import.js", "main.js")


def build() -> bytes:
    """Inline every runtime dependency with deterministic UTF-8 and LF endings."""
    page = (SOURCE / "index.html").read_text(encoding="utf-8")
    modules = []
    for name in SCRIPTS:
        code = (SOURCE / name).read_text(encoding="utf-8")
        if "</script" in code.lower():
            raise ValueError(f"Unexpected closing script tag in {name}")
        modules.append(f"// src/{name}\n{code}")

    styles = (SOURCE / "styles.css").read_text(encoding="utf-8")
    if "</style" in styles.lower():
        raise ValueError("Unexpected closing style tag in CSS")
    for token, value in (("{{styles.css}}", styles), ("{{scripts}}", "\n".join(modules))):
        if page.count(token) != 1:
            raise ValueError(f"Expected one {token} placeholder")
        page = page.replace(token, value)
    return page.encode("utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail if the saved HTML is stale.")
    args = parser.parse_args()
    bundle = build()
    for output in OUTPUTS:
        name = output.relative_to(ROOT)
        if args.check:
            if not output.is_file() or output.read_bytes() != bundle:
                raise SystemExit(f"{name} is stale. Run python3 build.py.")
            print(f"{name} matches src/.")
        else:
            output.parent.mkdir(exist_ok=True)
            output.write_bytes(bundle)
            print(f"Built {name} ({len(bundle):,} bytes)")


if __name__ == "__main__":
    main()
