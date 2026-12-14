# <img src="./assets/icon.svg" width="36" height="36" /> RJ号折跃门

[![版本](https://img.shields.io/github/package-json/v/Leovikii/rj-warp-gate/main?label=version)](https://github.com/Leovikii/rj-warp-gate/releases/latest)
[![许可证](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FLeovikii%2Frj-warp-gate%2Fmain%2Fpackage.json&query=%24.license&label=license&color=blue)](./LICENSE)

[🌐 English](./README.md) | [🇭🇰/🇹🇼 繁體中文](./README-zh-TW.md)

**RJ号折跃门** 是一款极客风油猴脚本。它以 RJ 号为魔法媒介，无缝串联了南+（South Plus）论坛、DLsite 的元数据网络以及 ASMR ONE 的在线视听资源，提供强大的双向跨站检索体验。

项目主页：[GitHub](https://github.com/Leovikii/rj-warp-gate)。脚本元数据中的主页入口也统一指向这里，便于查看源码、文档和版本发布。

![RJ号折跃门 Demo](./assets/demo.png)

## 🌟 主要特性

- **论坛信息预览**：在南+点击 RJ 号，即可查看封面、标题、声优、标签、发售日、销量和快捷入口。
- **跨站资源搜索**：在 DLsite 打开悬浮控件，即可查找对应的南+帖子和 ASMR ONE 试听页面。需要登录时，选择南+ 右侧的「登入」，在新标签页登录后返回 DLsite 选择「重试」。
- **移动端友好**：弹窗始终保持在可见区域内，长标题不会再触发横向滚动；DLsite 悬浮按钮会移到结果弹窗上方，再次点击按钮或轻触弹窗外即可收起，按钮随即回到原位。空间不足时按钮会暂时隐藏。
- **关闭与重试**：按 Esc 可关闭两站的弹窗。南+ 预览失败时，点击重试可重新加载作品详情。若 ASMR ONE 查询也失败或无结果，会一并重查。
- **更快的首次预览**：浏览器和网络空闲时，可提前加载附近作品的轻量信息。
- **夜间模式与多语言**：提供南+夜间主题，并自动支持简体中文、繁体中文和英文。

### 悬浮按钮上的标识

南+（SP）和 ASMR ONE 各自更新。一个来源仍在检索时，另一个来源的结果已经可以查看。不支持的来源会隐藏。

| 状态 | SP | ASMR |
| --- | --- | --- |
| 检索中 | … | … |
| 有资源 | 帖子数，超过 999 显示 999+ | ✓ 可试听 |
| 暂无资源 | 0 | − |
| 未登录 | 琥珀色锁，打开弹窗选择「登入」 | 不适用 |
| 请求失败 | 红色 ! | 红色 ! |

## 🚀 安装指南

首先，请在浏览器中安装用户脚本管理器，强烈推荐使用 [Tampermonkey (油猴)](https://www.tampermonkey.net/)。然后，选择以下任意一种方式安装：

- **方式 A：通过 SleazyFork 安装（推荐）**
  点击 **[此处](https://sleazyfork.org/zh-CN/scripts/583340-rj-warp-gate)** 安装，支持后续自动更新。

- **方式 B：通过 GitHub Release 安装**
  点击 **[此处](https://github.com/Leovikii/rj-warp-gate/releases/latest/download/rj-warp-gate.user.js)** 安装由 GitHub Actions 全自动打包的最新主线版本。

## 开源许可

Copyright © 2026 Viki。RJ 号折跃门仅采用 [GNU 通用公共许可证第 3 版](./LICENSE)（`GPL-3.0-only`）授权。
