# <img src="./assets/icon.svg" width="36" height="36" /> RJ號折躍門

[![版本](https://img.shields.io/github/package-json/v/Leovikii/rj-warp-gate/main?label=version)](https://github.com/Leovikii/rj-warp-gate/releases/latest)
[![授權條款](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FLeovikii%2Frj-warp-gate%2Fmain%2Fpackage.json&query=%24.license&label=license&color=blue)](./LICENSE)

[🌐 English](./README.md) | [🇨🇳 简体中文](./README-zh.md)

**RJ號折躍門** 是一款極客風油猴腳本。它以 RJ 號為魔法媒介，無縫串聯了南+（South Plus）論壇、DLsite 的元數據網絡以及 ASMR ONE 的在線視聽資源，提供強大的雙向跨站檢索體驗。

專案主頁：[GitHub](https://github.com/Leovikii/rj-warp-gate)。腳本元資料中的主頁入口也統一指向這裡，方便查看原始碼、文件和版本發佈。

![RJ號折躍門 Demo](./assets/demo.png)

## 🌟 主要特性

- **論壇資訊預覽**：在南+點擊 RJ 號，即可查看封面、標題、聲優、標籤、發售日、銷量和快捷入口。
- **跨站資源搜尋**：在 DLsite 開啟懸浮控制項，即可查找對應的南+帖子和 ASMR ONE 試聽頁面。需要登入時，選擇南+ 右側的「登入」，在新分頁登入後回到 DLsite 選擇「重試」。
- **行動端友好**：彈窗始終保持在可見區域內，長標題不會再觸發橫向捲動；DLsite 浮動按鈕會移到結果彈窗上方，再次點擊按鈕或輕觸彈窗外即可收起，按鈕隨即回到原位。空間不足時按鈕會暫時隱藏。
- **關閉與重試**：按 Esc 可關閉兩站的彈窗。南+ 預覽失敗時，點擊重試可重新載入作品詳情。若 ASMR ONE 查詢也失敗或無結果，會一併重新查詢。
- **更快的首次預覽**：瀏覽器和網絡空閒時，可提前載入附近作品的輕量資訊。
- **夜間模式與多語言**：提供南+夜間主題，並自動支援簡體中文、繁體中文和英文。

### 浮動按鈕上的標記

南+（SP）和 ASMR ONE 會分別更新。當其中一個來源仍在搜尋時，已可查看另一個來源的結果。不支援的來源會隱藏。

| 狀態 | SP | ASMR |
| --- | --- | --- |
| 搜尋中 | … | … |
| 有資源 | 貼文數，超過 999 顯示 999+ | ✓ 可試聽 |
| 暫無資源 | 0 | − |
| 未登入 | 琥珀色鎖頭，開啟彈窗選擇「登入」 | 不適用 |
| 請求失敗 | 紅色 ! | 紅色 ! |

## 🚀 安裝指南

首先，請在瀏覽器中安裝用戶腳本管理器，強烈推薦使用 [Tampermonkey (油猴)](https://www.tampermonkey.net/)。然後，選擇以下任意一種方式安裝：

- **方式 A：通過 SleazyFork 安裝（推薦）**
  點擊 **[此處](https://sleazyfork.org/zh-TW/scripts/583340-rj-warp-gate)** 安裝，支持後續自動更新。

- **方式 B：通過 GitHub Release 安裝**
  點擊 **[此處](https://github.com/Leovikii/rj-warp-gate/releases/latest/download/rj-warp-gate.user.js)** 安裝由 GitHub Actions 全自動打包的最新主線版本。

## 開源授權

Copyright © 2026 Viki。RJ 號折躍門僅採用 [GNU 通用公眾授權條款第 3 版](./LICENSE)（`GPL-3.0-only`）授權。
