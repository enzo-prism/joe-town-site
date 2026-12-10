#!/usr/bin/env python3
"""Export the game's sprites into images/v16/art/ (not deployed).

    python3 scripts/export_sprites.py <game checkout> [extra sprite names...]

Re-exports every images/v16/art/<name>.webp from
<game>/Sources/GameRenderer/Resources/VillageSprites/<name>.png, plus any extra names given.
motion_* strips keep their full size (four 224 px cells); everything else is scaled to at
most 480 px wide with Lanczos. WebP with alpha, quality 86. No retouching.
Then run scripts/provenance.py and scripts/validate_site.py.
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "images/v16/art"


def export(src: Path, dst: Path) -> tuple[int, int]:
    im = Image.open(src).convert("RGBA")
    if not src.stem.startswith("motion_") and im.width > 480:
        im = im.resize((480, round(im.height * 480 / im.width)), Image.LANCZOS)
    im.save(dst, "WEBP", quality=86, method=6, exact=False)
    return im.size


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    sprites = Path(sys.argv[1]).expanduser() / "Sources/GameRenderer/Resources/VillageSprites"
    names = sorted({p.stem for p in ART.glob("*.webp")} | set(sys.argv[2:]))
    for name in names:
        src = sprites / f"{name}.png"
        if not src.exists():
            print(f"missing in game: {name}")
            continue
        w, h = export(src, ART / f"{name}.webp")
        print(f"{name}.webp {w}x{h}")


if __name__ == "__main__":
    main()
