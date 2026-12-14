# RJ Warp Gate 全局开发规范

本文件为项目唯一的全局工程规范，适用于人工贡献者与 AI agents。根目录 `README.md` / `README-zh.md` / `README-zh-TW.md` 仅面向脚本用户，不作为实现规格；当前版本的范围与跟踪见同目录 `v<version>.md`（开发文档）与 `v<version>-ledger.md`（台账）。

冲突优先级：用户当前明确要求 > 当前版本文档 > 本规范。

---

## 1. 架构与依赖方向

```text
entrypoints (src/main.ts) / site adapters (src/sites/) / Preact UI (src/ui/)
                                ↓
                  application controllers (src/application/)
                                ↓
                 domain & provider contracts (src/domain/, src/services/)
                                ↓
              infrastructure & providers (src/infrastructure/, src/providers/)
```

- **单向依赖**：严禁下层反向引用上层，严禁循环依赖。
  - `domain/`、`services/` 不得引用 Preact、DOM、GM 全局变量或具体站点。
  - `ui/` 不得直接调用 GM API、拼接缓存键、或 import 具体 `providers/*` 实现。
  - `sites/` 负责页面识别、DOM 增强与挂载，不负责业务缓存与远端数据合并。
- **框架无关核心**：除 `src/ui/` 与站点挂载入口外，禁止依赖 `preact`。
- **端口与适配器**：网络（`HttpClient`）、存储（`KeyValueStorage`）、剪贴板（`TextClipboard`）通过接口注入；生产走 GM 适配器，测试走内存实现。业务模块不直接判断或裸调 `GM_*`。
- **Provider 扩展**：通过 `MetadataProvider` / `ResourceProvider` 与显式 `ProviderRegistry` 接入，控制器与通用 UI 只依赖协议与归一化模型（`WorkSummary` / `ResourceResult`）。仅至少两个站点复用的字段才提升到领域模型，其余放 `metadata`。
- **领域不变量**：
  - RJ 编号必须经 `src/domain/rj-code.ts` 单一入口校验与归一化，禁止各模块重复手写正则。
  - 异步状态使用可判别联合 `QueryState<T>`（`idle | loading | success | empty | error`），禁止用多个布尔值隐含状态；写回前校验 `generation` 或查询键，防止旧响应覆盖新状态。
  - 错误使用结构化 `AppErrorKind`（`network | timeout | aborted | http | not-found | unauthorized | rate-limited | parse | invalid-data`）；禁止通过匹配自然语言判断错误类型，UI 必须展示本地化后的用户消息而非底层英文异常文本。

---

## 2. 核心功能不变量

### 2.1 South Plus RJ 预取
- 仅在初始 DOM 扫描后调度一轮（优先 `requestIdleCallback` 2s timeout，否则 800–1200ms 延迟）；`MutationObserver` 后续发现的节点不追加预取。
- 候选按「视口内优先 → 距视口顶部最近 → 文档顺序」排序去重；最多探查 6 个候选的缓存状态，最多发起 **2 个** 实际网络请求（缓存命中/in-flight 不耗预算）。
- 默认串行（并发 1）、单请求超时 ≤ 6s、不自动重试；仅请求 DLsite 轻量元数据，不触发 South Plus 搜索、ASMR ONE 查询或封面下载。
- 准入条件：`visibilityState === 'visible'`、`navigator.onLine !== false`、非 `saveData`、非 `slow-2g`/`2g`、当前无用户交互查询占用。页面隐藏时取消未开始预取；用户操作优先并复用同查询键的 in-flight Promise；任何失败静默退化，不展示错误 UI。

### 2.2 South Plus 跨标签搜索协调
- 所有 DLsite 标签页通过 GM 存储共享 FIFO 等待队列（每个等待者独立键 + 心跳，读取时清理失活项），按 `enqueuedAt` 与 `owner` 稳定排序。
- 相邻搜索启动保持 **10.5s** start-to-start 冷却间隔；单次等待上限 **60s**；轮询默认 500ms（仅本地存储）。
- 队列层与 Provider 均不自动重试；手动重试只重跑 `error` / `empty` 状态的 Provider，不重复请求已成功的数据源；取消查询须清理等待项且不消耗新冷却租约。

### 2.3 脱敏诊断日志
- 内存环形缓冲区上限 **12 条**，刷新即清空；仅记录网络错误、超时和非 2xx HTTP 响应。
- 仅允许记录阶段、方法、脱敏后的 `origin + pathname`、传输类型、状态码与耗时；禁止记录 URL 查询参数、headers、POST body、Cookie、认证信息或响应正文。

---

## 3. 工程约束

- **TypeScript**：保持 `strict: true`，禁止新增隐式 `any`，外部数据先以 `unknown` 校验；避免无证明的非空断言；禁止将 DOM、Promise 或响应式对象写入 GM 存储。
- **网络与缓存**：
  - 所有请求走统一 `HttpClient`（交互默认 10s，预取 ≤ 6s），一致处理错误/超时/取消并传 `diagnosticLabel`。
  - 缓存键集中定义在 `src/infrastructure/cache/cache-keys.ts`；缓存记录带 `schemaVersion` 与绝对时间戳 `expiresAt`（防御未来时钟偏移与损坏数据）。
  - `force` 仅绕过目标查询缓存，不清空无关键；空结果 TTL 短于成功结果；网络/解析失败不持久缓存；全量过期清理仅在空闲阶段分批执行。
- **DOM、渲染与移动端**：
  - 每页 Preact Root 数量固定（不随 RJ 数量增长）；South Plus 仅一个 `MutationObserver`（微任务批处理）+ 事件委托；跳过可编辑区域，不破坏原链接语义。
  - 样式统一使用 `rwg-` 前缀，不依赖宿主默认样式，支持 `prefers-reduced-motion`，图片默认懒加载。
  - **界面文案极简原则**：菜单、按钮、标题栏与状态提示文案须极简清晰，避免冗长说明性注释、重复主语与多余副标题；菜单和功能应通过简短动作词、明确图标和布局做到自身不言之明（例如按钮用「重试」「去登录」而非「点击重试」「请先点击此处登录」）。
  - 移动端判定须统一结合 `visualViewport`、紧凑横屏与主指针 `(pointer: coarse)`（不得单靠 `window.innerWidth <= 768` 或 `maxTouchPoints`）；禁止改写宿主 viewport meta 或给宿主 `html`/`body` 设置 `overflow-x: hidden`。
  - 资源结果列表在组件边界内通过 `min-width: 0`、`max-width: 100%`、`overflow-wrap: anywhere` 消除横向溢出，长列表仅纵向滚动并配合覆盖式淡出滚动条。
  - South Plus 移动底部弹窗在视口滚动时关闭；DLsite 移动底部弹窗支持点击弹窗外收起，FAB 临时移至弹窗上方，空间不足时隐藏，关闭后恢复原位置且不写入临时坐标；桌面弹窗空间不足时以 `bottom` 锚定向上展开。
- **Preact**：组件保持纯渲染，Effect 必须清理副作用，列表 `key` 使用稳定业务标识。

---

## 4. 验证、CI 与发布

- **依赖维护**：每个版本启动时运行 `npm outdated` 和完整 `npm audit`，在发布前复核。开发期间收到安全公告时及时检查相关依赖链。先更新声明范围内的版本，再逐项验证跨主版本升级。以最新兼容的稳定版为目标，检查 peer 约束，保留并提交 `package-lock.json`，用 `npm ci` 验证可复现安装。避免强制修复或忽略 peer 冲突。
- **审计标准**：生产依赖零告警，完整审计以零告警为目标，严重与高危阻断 CI。开发依赖的中低危残留须在版本台账记录依赖链、影响、缓解措施与复查时机。审计服务不可用时重试，不能视作通过。
- **构建回归**：修改 JSX、构建插件或框架时，使用本地 harness 分别验证开发模式及构建产物。保持 Vite 与 TypeScript 的 Preact 自动 JSX 转换一致。
- **环境与门禁**（Node 26 + npm）：
  ```bash
  npm ci
  npm audit --omit=dev --audit-level=low
  npm audit --include=dev --audit-level=high
  npm run typecheck
  npm run lint
  npm run test
  npm run build
  npm run test:build
  ```
- **测试边界**：单元测试与组件测试使用固定 fixture 与内存适配器，禁止访问真实外网；保留 `test/harness.html` 与 `test/dlsite-harness.html` 用于本地浏览器布局/交互冒烟，不得当作死文件删除。
- **权限与产物**：产物不得含 Vue、Preact devtools 或 source map；`@match` / `@connect` / `@grant` 与实际调用严格一致，禁止使用 `@connect *`。
- **仓库与元数据**：
  - 仓库地址统一为全小写 `https://github.com/Leovikii/rj-warp-gate`（`package.json`、`vite.config.ts`、三语言 README 保持一致）。
  - 许可证统一使用 SPDX 标识 `GPL-3.0-only`（不改写第三方依赖锁文件字段）。
  - Release 标题格式为 `RJ Warp Gate v<version>`（品牌名 + 版本号，不含连字符）。
- **CI 流程**（`.github/workflows/release.yml`）：
  - 所有指向 `main` 的 PR 运行必需检查 `quality-checks`，不触发发布。
  - `main` push 时读取 `package.json` 版本：对应 `v*` tag 不存在则在检查通过后自动打 tag 并发布（复用同一 workflow artifact，不二次构建）；tag 或 Release 已存在则跳过发布。**因此开发期在准备正式发布前不得提前把 `package.json` 版本号推至 `main`。**

---

## 5. AI 工作流

1. 修改前检查 `git status`，保留无关改动；先读本规范与当前版本文档/台账。
2. 遵循最小完整改动原则，不在同一变更中混合无关视觉重设计与架构重构。
3. 变更完成后运行与风险相称的验证命令，交付时如实说明已执行与未执行的检查项。
4. 同步更新当前版本文档/台账；若改变用户可见行为或安装信息，同步三语言根 README。
