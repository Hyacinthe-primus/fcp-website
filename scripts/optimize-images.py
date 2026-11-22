"""Regenerate the website's optimized image assets.

Usage:
    python scripts/optimize-images.py

Requires Pillow (`pip install pillow`).

Feature screenshots are written as 1200px-wide WebP files next to their PNG
sources. The demo clips are produced separately with ffmpeg:

    ffmpeg -i images/preview.gif -vf "scale=960:-2:flags=lanczos" \
      -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p \
      -movflags +faststart -an images/preview.mp4
    ffmpeg -i images/preview.gif -frames:v 1 -vf "scale=960:-2:flags=lanczos" \
      -c:v libwebp -quality 82 images/preview-poster.webp

Repeat the two commands for images/features/ui.gif, writing to
images/features/ui.mp4 and images/features/ui-poster.webp.
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
FEATURES = ROOT / "images" / "features"
MAX_WIDTH = 1200
QUALITY = 82


def save_webp(source: Path, destination: Path) -> None:
    image = Image.open(source)
    if image.mode not in ("RGB", "RGBA"):
        image = image.convert("RGBA" if "A" in image.getbands() else "RGB")

    if image.width > MAX_WIDTH:
        height = round(image.height * MAX_WIDTH / image.width)
        image = image.resize((MAX_WIDTH, height), Image.Resampling.LANCZOS)

    image.save(destination, "WEBP", quality=QUALITY, method=6)
    print(f"{destination.relative_to(ROOT)}: {image.width}x{image.height}, {destination.stat().st_size // 1024} KB")


def main() -> None:
    # ui.png is an old unused screenshot; ui.gif is handled by ffmpeg instead.
    for source in sorted(FEATURES.glob("*.png")):
        if source.stem == "ui":
            continue
        save_webp(source, source.with_suffix(".webp"))

    logo = Image.open(ROOT / "images" / "logo.png").convert("RGBA")
    logo = logo.resize((128, 128), Image.Resampling.LANCZOS)
    logo_path = ROOT / "images" / "logo-128.png"
    logo.save(logo_path, "PNG", optimize=True)
    print(f"{logo_path.relative_to(ROOT)}: 128x128, {logo_path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
