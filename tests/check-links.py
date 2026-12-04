"""Check relative HTML links from the hub, versions, and all current tool pages."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
PAGES = (
    "index.html",
    "versions.html",
    "Discord/1.2/index.html",
    "LettertoNumber/LettertoNumber_New_5.5.html",
    "Minecraft/Combiner/1.6/index.html",
    "Minecraft/Combiner/Creator (Beta)/1.0-beta.2/index.html",
    "Prank-Links/1.1/index.html",
    "Roblox/Combined/1.0-beta.2/index.html",
    "Roblox/Join Game Link/1.1/index.html",
    "Roblox/Randome Game/1.1/index.html",
)


class LinkParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        self.links.extend(value for key, value in attrs if key in {"href", "src"} and value)


def check():
    failures = []
    count = 0
    for name in PAGES:
        file = ROOT / name
        if not file.is_file():
            failures.append(f"Missing page: {name}")
            continue
        parser = LinkParser()
        parser.feed(file.read_text(encoding="utf-8-sig"))
        for raw in parser.links:
            url = urlsplit(raw)
            if url.scheme or url.netloc or not url.path:
                continue
            count += 1
            if url.path.startswith("/"):
                failures.append(f"{name}: root-relative URL {raw!r} breaks a project Pages site")
                continue
            candidate = (file.parent / unquote(url.path)).resolve()
            if candidate.is_dir():
                candidate /= "index.html"
            if not candidate.is_relative_to(ROOT) or not candidate.is_file():
                failures.append(f"{name}: missing local target {raw!r}")
    if failures:
        raise SystemExit("\n".join(failures))
    print(f"Checked {count} local paths in {len(PAGES)} pages.")


if __name__ == "__main__":
    check()
