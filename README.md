# <img src="./assets/icon.svg" width="36" height="36" /> RJ Warp Gate

[![Version](https://img.shields.io/github/package-json/v/Leovikii/rj-warp-gate/main?label=version)](https://github.com/Leovikii/rj-warp-gate/releases/latest)
[![License](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FLeovikii%2Frj-warp-gate%2Fmain%2Fpackage.json&query=%24.license&label=license&color=blue)](./LICENSE)

[🇨🇳 简体中文](./README-zh.md) | [🇭🇰/🇹🇼 繁體中文](./README-zh-TW.md)

**RJ Warp Gate** is a powerful Tampermonkey script that bridges South Plus forums, DLsite, and ASMR ONE. It transforms static RJ codes into an interactive, beautifully designed experience and provides seamless cross-site resource searching.

Project homepage: [GitHub](https://github.com/Leovikii/rj-warp-gate). The userscript metadata also points here for source code, documentation, and releases.

![RJ Warp Gate Demo](./assets/demo.png)

## 🌟 Features

- **Forum previews**: Click an RJ code on South Plus to view its cover, title, cast, tags, release date, sales, and quick links.
- **Cross-site search**: Open the floating control on DLsite to find matching South Plus posts and ASMR ONE listening pages. If needed, select **Sign in** next to South Plus. After signing in on the new tab, return to DLsite and select **Retry**.
- **Mobile-friendly UI**: Popups stay inside the visible screen and long titles no longer create horizontal scrolling. On DLsite, the floating button moves above the results. Tap it again or tap outside to close the panel and restore the button’s position. If there isn’t enough room, the button hides until you close the panel.
- **Close and retry**: Press Esc to close either popup. If a preview fails on South Plus, retry to reload the work details and check ASMR ONE again if the first search failed or returned no results.
- **Faster first preview**: Nearby metadata can load quietly in advance when the browser and network are idle.
- **Dark mode and languages**: Includes a South Plus dark theme and automatically supports English, Simplified Chinese, and Traditional Chinese.

### Reading the floating button

South Plus (SP) and ASMR ONE update independently. You can open results from one source while the other is still searching. Only sources that support the work appear.

| Status | SP | ASMR |
| --- | --- | --- |
| Searching | … | … |
| Available | Post count, capped at 999+ | ✓ Ready to play |
| No results | 0 | − |
| Signed out | Amber lock. Open the panel and select **Sign in**. | Not applicable |
| Request failed | Red ! | Red ! |

## 🚀 Installation

First, install a user script manager such as [Tampermonkey](https://www.tampermonkey.net/). Then, choose one of the following methods to install RJ Warp Gate:

- **Method A: Install via SleazyFork (Recommended)**
  Click **[Here](https://sleazyfork.org/zh-CN/scripts/583340-rj-warp-gate)** to install and get automatic updates.

- **Method B: Install via GitHub Release**
  Click **[Here](https://github.com/Leovikii/rj-warp-gate/releases/latest/download/rj-warp-gate.user.js)** to install the latest build directly from our GitHub Actions CI/CD.

## License

Copyright © 2026 Viki. RJ Warp Gate is licensed under the [GNU General Public License version 3 only](./LICENSE) (`GPL-3.0-only`).
