"""Read the explicitly ordered RoomPilot JavaScript source fragments."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read_source(root=ROOT):
    src = root / "src"
    names = json.loads((src / "manifest.json").read_text(encoding="utf-8"))
    if not isinstance(names, list) or not names or not all(isinstance(n, str) for n in names):
        raise ValueError("src/manifest.json must be a non-empty list of paths")
    if len(set(names)) != len(names):
        raise ValueError("Duplicate source fragment in manifest")
    actual = {p.relative_to(src).as_posix() for p in src.rglob("*.js")}
    if set(names) != actual:
        raise ValueError(f"Source manifest mismatch: missing={sorted(actual-set(names))}, unknown={sorted(set(names)-actual)}")
    return "".join((src / n).read_text(encoding="utf-8") for n in names)
