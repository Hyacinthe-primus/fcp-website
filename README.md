<p align="center">
  <img src="images/logo.png" alt="File Converter Pro" width="110">
</p>

<h1 align="center">File Converter Pro – Website</h1>

<p align="center">
  The official website for <strong>File Converter Pro</strong>, a free and offline file converter for Windows.
</p>

<p align="center">
  <a href="https://file-converter-pro.org/">Website</a> •
  <a href="https://github.com/Hyacinthe-primus/File-Converter-Pro">App Source Code</a> •
  <a href="https://ko-fi.com/hyacinthe_primus/goal?g=0">Support</a>
</p>

<p align="center">
  <a href="https://github.com/Hyacinthe-primus/fcp-website/actions/workflows/check-download-links.yml">
    <img src="https://github.com/Hyacinthe-primus/fcp-website/actions/workflows/check-download-links.yml/badge.svg" alt="Check download links">
  </a>
</p>

---

## Overview

This repository contains the official website of **File Converter Pro**.

The website provides information about the application, its features, documentation, roadmap, and download options.

Version numbers, download URLs and shared project links are centralized in [`js/config.js`](js/config.js), so a release only needs the version and asset URLs updated there.

## Tech Stack

| Technology | Usage |
|------------|-------|
| **HTML5** | Page structure |
| **CSS3** | Styling and responsive design |
| **Vanilla JavaScript** | Interactivity |
| **WebP / MP4 (H.264)** | Optimized screenshots and demo clips |
| **Font Awesome 6.4** | Icons |
| **Google Fonts** | Archivo Black, Libre Franklin & Space Mono |
| **GitHub Pages** | Deployment |

## Pages

| Page | Description |
|------|-------------|
| [`index.html`](index.html) | Landing page |
| [`features.html`](features.html) | Feature showcase |
| [`download.html`](download.html) | Download options and donation modal |
| [`roadmap.html`](roadmap.html) | Development roadmap |
| [`docs.html`](docs.html) | Full documentation |
| [`404.html`](404.html) | Custom not-found page |

## Assets

The pages load optimized delivery assets:

- `images/preview.mp4` + `images/preview-poster.webp` replace the hero `preview.gif`.
- `images/features/ui.mp4` + `images/features/ui-poster.webp` replace the feature `ui.gif`.
- `images/features/*.webp` are 1200px-wide WebP versions of the PNG screenshots.
- `images/logo-128.png` is the logo size used by the site; `images/logo.png` remains the full-resolution source.
- The original PNG/GIF files are kept as source assets and are not requested by the pages.

After replacing a feature screenshot, regenerate the WebP derivatives with:

```bash
python scripts/optimize-images.py
```

This optional step requires [Pillow](https://pillow.readthedocs.io/). The demo clips are produced with `ffmpeg`; see the commands in the script's docstring.

## Download link check

[`check-download-links.yml`](.github/workflows/check-download-links.yml) runs daily and whenever download-related files change. It reads the version and asset URLs from `js/config.js`, scans the HTML for download links, and verifies everything against the latest **stable** release of the app repository, ignoring drafts, prereleases, and beta/alpha/rc tags.

Run the same check locally with:

```bash
python scripts/check-download-links.py
```

`robots.txt`, `sitemap.xml`, and `404.html` provide the search-engine and GitHub Pages plumbing.

## Local Development

No build step or dependencies are required.

### Option 1 - Open directly

Open any `.html` file in your browser.

### Option 2 - Run a local server

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## Links

- **Website:** [file-converter-pro.org](https://file-converter-pro.org/)
- **App Source Code:** [GitHub](https://github.com/Hyacinthe-primus/File-Converter-Pro)
- **Wiki:** [File Converter Pro Wiki](https://github.com/Hyacinthe-primus/File-Converter-Pro/wiki)
- **Themes:** [FCP Themes](https://github.com/Hyacinthe-primus/FCP-themes)
- **Support:** [Ko-fi](https://ko-fi.com/hyacinthe_primus/goal?g=0)

## License

Licensed under the **GNU General Public License v3.0** (GPLv3). See the full license text at [gnu.org/licenses/gpl-3.0.html](https://www.gnu.org/licenses/gpl-3.0.html#license-text).

&copy; **Prime Enterprises**.