#!/usr/bin/env python3
"""Verify that the website's download links point to the latest stable release.

This script:

1. Reads the version and download URLs from js/config.js.
2. Finds every GitHub release-asset URL used by the site's HTML and config.
3. Selects the latest stable release from the File Converter Pro repository,
   ignoring drafts, prereleases, and tags/names containing alpha/beta/rc/etc.
4. Checks that the site version matches the latest stable tag.
5. Checks that every referenced asset exists in that release and that each URL
   still resolves.

Exits non-zero with GitHub Actions annotations on failure.
"""

from __future__ import annotations

import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "js" / "config.js"
REPO = "Hyacinthe-primus/File-Converter-Pro"
RELEASES_API = f"https://api.github.com/repos/{REPO}/releases?per_page=100"
USER_AGENT = "fcp-website-download-link-check"
TIMEOUT = 30

BETA_RE = re.compile(r"(?i)\b(?:alpha|beta|rc|preview|nightly|dev)\d*\b")
DOWNLOAD_RE = re.compile(
    r"https://github\.com/" + re.escape(REPO) + r"/releases/(?:latest/)?download/[^\s\"'<>]+"
)


def fail(message: str) -> None:
    print(f"::error::{message}")
    raise SystemExit(1)


def api_get(url: str) -> list[dict]:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": USER_AGENT,
    }
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"

    request = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
            data = json.load(response)
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace")[:300]
        fail(f"GitHub API returned HTTP {exc.code} for {url}: {detail}")
    except urllib.error.URLError as exc:
        fail(f"GitHub API request failed for {url}: {exc.reason}")

    if not isinstance(data, list):
        fail(f"Unexpected GitHub API response for {url}")
    return data


def is_beta(release: dict) -> bool:
    label = f"{release.get('tag_name', '')} {release.get('name', '')}"
    return bool(BETA_RE.search(label))


def is_stable(release: dict) -> bool:
    return not release.get("draft") and not release.get("prerelease") and not is_beta(release)


def check_url(url: str) -> int:
    """Return the HTTP status for a URL without downloading the asset."""
    for method, extra_headers in (("HEAD", {}), ("GET", {"Range": "bytes=0-0"})):
        headers = {"User-Agent": USER_AGENT, **extra_headers}
        request = urllib.request.Request(url, method=method, headers=headers)
        try:
            with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
                return response.status
        except urllib.error.HTTPError as exc:
            if method == "HEAD" and exc.code in (403, 405):
                continue
            return exc.code
        except urllib.error.URLError:
            return 0
    return 0


def read_config_value(source: str, key: str) -> str:
    match = re.search(rf'\b{key}:\s*"([^"]+)"', source)
    if not match:
        fail(f"Could not read {key} from {CONFIG.relative_to(ROOT)}")
    return match.group(1)


def collect_download_urls(config_source: str) -> set[str]:
    urls = set()
    html_files = [path for path in sorted(ROOT.rglob("*.html")) if ".git" not in path.parts]
    files = [CONFIG, *html_files]
    for path in files:
        text = path.read_text(encoding="utf-8") if path != CONFIG else config_source
        for match in DOWNLOAD_RE.finditer(text):
            urls.add(match.group(0).rstrip(").,;"))
    return urls


def write_summary(lines: list[str]) -> None:
    path = os.environ.get("GITHUB_STEP_SUMMARY")
    if path:
        with open(path, "a", encoding="utf-8") as summary:
            summary.write("\n".join(lines) + "\n")


def main() -> int:
    config_source = CONFIG.read_text(encoding="utf-8")
    site_version = read_config_value(config_source, "version")
    installer_url = read_config_value(config_source, "installerUrl")
    portable_url = read_config_value(config_source, "portableUrl")

    releases = api_get(RELEASES_API)
    stable = [release for release in releases if is_stable(release)]
    excluded = [release for release in releases if not is_stable(release)]

    if not stable:
        fail("No stable releases found (all releases are drafts, prereleases, or betas)")

    stable.sort(
        key=lambda release: release.get("published_at") or release.get("created_at") or "",
        reverse=True,
    )
    latest = stable[0]
    latest_tag = latest.get("tag_name", "")
    latest_version = latest_tag.lstrip("vV")
    assets = {asset.get("name") for asset in latest.get("assets", []) if asset.get("name")}

    failures: list[str] = []
    if latest_version != site_version.lstrip("vV"):
        failures.append(
            f"site version {site_version} does not match latest stable release {latest_tag}"
        )

    urls = collect_download_urls(config_source)
    if not urls:
        failures.append("no download URLs found in the site")

    url_results: list[tuple[str, str, int]] = []
    for url in sorted(urls):
        asset_name = url.rsplit("/", 1)[-1]
        if "/releases/latest/download/" not in url:
            failures.append(f"download URL does not use /releases/latest/: {url}")
        if asset_name not in assets:
            failures.append(f"asset {asset_name} is not in the latest stable release {latest_tag}")

        status = check_url(url)
        url_results.append((url, asset_name, status))
        if status not in (200, 206):
            failures.append(f"{url} resolved to HTTP {status}")

    print(f"Latest stable release: {latest_tag} ({latest.get('published_at', 'unknown date')})")
    print(f"Site version: {site_version}")
    if excluded:
        tags = ", ".join(release.get("tag_name", "?") for release in excluded)
        print(f"Excluded prerelease/beta releases: {tags}")
    print(f"Checked {len(url_results)} unique download URLs:")
    for url, asset_name, status in url_results:
        print(f"  {'OK' if status in (200, 206) else 'FAIL'} {status} {asset_name}")

    summary = [
        "## Download link check",
        "",
        "| | |",
        "|---|---|",
        f"| Latest stable release | `{latest_tag}` |",
        f"| Site version | `{site_version}` |",
        f"| Checked URLs | {len(url_results)} |",
    ]
    if excluded:
        summary.append(
            "| Excluded beta/prerelease | "
            + ", ".join(f"`{release.get('tag_name', '?')}`" for release in excluded)
            + " |"
        )
    summary.append(f"| Result | {'❌ failed' if failures else '✅ passed'} |")
    if failures:
        summary.extend(["", "### Failures", *[f"- {failure}" for failure in failures]])
        write_summary(summary)
        for failure in failures:
            print(f"::error::{failure}")
        return 1

    write_summary(summary)
    print("All download links are valid and point to the latest stable release.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
