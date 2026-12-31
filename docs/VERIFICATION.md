# 验证记录：哪些已经实测，哪些还没有

记录时间：2026-12-29。环境：Windows，OpenIDEA 0.1.63（Build `7e204e1`，插件 API 1.26.0）。本主题的配色语言仿照 Trae Code 的 Deep Blue / Light 风格独立设计，不包含 Trae 的源码、扩展包或主题文件。目标是把“配置看起来对”与“真在 OpenIDEA 里渲染出来”分开说清楚。

## 1. 已经实测通过

### 1.1 主题插件契约（离线规则镜像）

- 依据 OpenIDEA `v0.1.63` 源码：`crates/ide-extension/src/manifest.rs`、`crates/ide-host/src/plugins/theme.rs`、`crates/ide-extension/src/package.rs`。
- 校验范围：manifest 必填字段、`id`、semver、`engines.openidea`、`[[contributes.themes]]` 路径必须在包内、主题/方案 JSON、每个 token 名称与值安全规则、合并后 ≤512 token、必需 token 覆盖、UI chrome 未被覆盖、主题包为数据插件（无 wasm / 无 capabilities）。
- 结果：**0 error / 0 warning**。两主题各 `4 theme tokens + 94 scheme tokens = 98 merged`。把 `dist/*.zip` 解压后再校验也通过，zip 内 7 个条目、`testzip` 无损坏。
- 本仓库的 `scripts/check-theme.mjs` 与独立的 `research/openidea-notes/validate_openidea_theme.py` 两套实现结论一致。
- 最初用 Rust 1.97 从 v0.1.63 tag 构建官方 `openidea-plugin` 时依赖编译超时；随后构建完成并实际运行了官方二进制 **`openidea-plugin 0.1.63`（plugin API 1.26.0）**：对签名 `.oiplugin` 与源码目录执行 `openidea-plugin check` 均输出 `ok`、退出码 0；并用官方 `openidea-plugin index` 在隔离目录生成索引条目，验证了发布者签名、icon 净化（sanitized SVG）与截图 bundle。CI 会用最新 v0.1.64（API 1.27）再跑一遍。

### 1.2 真实 OpenIDEA 0.1.63 前端渲染

**已通过官方 e2e 工作台实测**（不是桌面安装，也不是设计预览）：

- 环境：OpenIDEA `v0.1.63` 源码，Vite dev server `--port 1450`，Playwright + 系统 Chrome（本机缓存的 Playwright Chromium 版本不匹配，改用 `channel: "chrome"`），视口 1400×900，隔离运行，不写用户配置。
- 步骤：
  1. 从本仓库读取 `themes/trae-deep-blue.theme.json` + `trae-deep-blue.scheme.json`（Light 同理），合并 tokens。
  2. 在真实 workbench 里用官方 `openFromTree(page, "build.gradle.kts")` 打开编辑器（fixture 项目 `acme-api` 的 Kotlin 示例）。
  3. 调官方 `/src/features/plugins/themeRuntime.ts` 的 `applyPluginTheme({ pluginId: "wangbz73.trae-code-theme", theme: { id, name, kind, tokens } })`，并 `setTheme(kind)`。
  4. 断言 CSS 变量、编辑器计算样式，再截图。
- 结果：**`1 passed (13.3s)`**。真实截图：`screenshots/openidea-deep-blue-verified.png`、`screenshots/openidea-light-verified.png`。
- 计算样式断言：
  - Deep Blue：`data-theme=dark`；`data-plugin-theme=wangbz73.trae-code-theme/trae-deep-blue`；`.cm-editor` 背景 `rgb(24, 29, 39)`（`#181D27`）、前景 `rgb(209, 211, 219)`（`#D1D3DB`）、gutter `#181D27`。
  - Light：`.cm-editor` 背景 `rgb(255, 255, 255)`、前景 `rgb(49, 53, 58)`（`#31353A`）。
  - `:root` 的 `--syn-keyword`、`--syn-function`、`--syn-number`、`--syn-string` 等与仓库 JSON 一致。
- DOM 实测（Deep Blue，Kotlin fixture）：

| 文本 | CSS 变量 | 实际颜色 | 结果 |
| --- | --- | --- | --- |
| `package`, `val`, `fun` 等关键字 | `--syn-keyword` | `#B38CFF` | 与主题一致 |
| 字符串 | `--syn-string` | `#82D99F` | 与主题一致 |
| `0`, `20` 数字 | `--syn-number` | `#F48CCA` | 与主题一致 |
| `@RestController` 等 Kotlin 注解 | `--syn-decorator` | `#F29D79` | 符合预期（Kotlin 注解走 decorator） |
| 注释 | `--syn-comment` | `#737780`，`font-style: normal`、`font-weight: 400` | 直立，符合仿照风格 |
| `list`, `create`, `OrderController`, `OrderStatus`, `Page`, `OrderDto`, `status`, `page`, `service` | **`--syn-variable`**（同一 CSS 类 `ͼ20`） | `#DED47E` | **未达预期**：不是 `--syn-function` 橙 / `--syn-type` 青，见 §2 |

### 1.3 “函数/类型为什么在真实截图里是黄色”定位

在纯浏览器 Kotlin fixture（无 Kotlin LSP）中，我们做了哨兵实验：

- 将 15 个候选语法变量逐个临时设为 `rgb(1, 2, 3)`：**只有 `--syn-variable` 能改变** `list` / `create` / `OrderController` 等 span 的颜色。
- 改 `--syn-builtin`、`--syn-builtin-type`、`--syn-builtin-function`、`--syn-type`、`--syn-function`、`--syn-function-call`、`--syn-param` 等，均**完全不变**；把 `--syn-builtin` 改成 `#00FF00` 也不变。
- 这些 span 共用同一个类，命中的规则是 `.ͼ20 { color: var(--syn-variable); ... }`。

结论：这是**纯前端 Kotlin 语法分类**把函数名、类型名、参数、变量都打成 `t.variableName`（从而只有 `--syn-variable` 生效），不是主题变量写错，也不能靠改 `--syn-builtin*` 修复。若改成橙/青，变量、参数、函数名会一起变色，无法在该 fixture 里得到“函数橙、类型青、变量黄”的参考风格区分。原始探针输出存于 [`docs/evidence/kotlin-variable-probe.log`](./evidence/kotlin-variable-probe.log)。

所以主题 JSON 保留了：

```
--syn-function: #F29D79（声明）  --syn-function-call: #F29D79（调用）
--syn-type: #81CFE0              --syn-variable: #DED47E（变量/参数/self）
```

其中声明/调用、类型、变量的含义来自 OpenIDEA `src/editor/core/cm/highlight.ts` 的 Lezer 标签规则；有语义高亮（桌面 Java/Kotlin 语言服务、TS 语法等）时它们会各归其位。**纯浏览器 Kotlin fixture 的结果不能证明桌面语言服务下的函数/类型颜色**，列为未确认项。

## 2. 没有验证的部分（如实边界）

1. **桌面 OpenIDEA 的 Plugins 页安装/发现/Apply**：本会话对桌面 OpenIDEA 的 CUA 授权请求超时，无法操作桌面窗口。`plugin.toml`/zip 的规则校验通过且包结构正确，但没有在真实桌面点过“Install Plugin from Disk → Apply”。因此不能写“已在 OpenIDEA 桌面实机确认”。
2. **真实桌面 Java/Kotlin/TS 语言服务下的完整语法角色**：见 §1.3；需要桌面或带语义高亮的集成环境确认 `--syn-function` / `--syn-type` / `--syn-property` 等是否全部按预期命中。
3. **其他语言、终端、diff 完整观感**：仅对全部 token 做了对比度/契约校验和离线预览；未在真实 IDE 里逐一打开 Java/TS/Python/JSON/HTML/CSS/Markdown/Diff 检查。
4. **官方 `openidea-plugin check` 二进制**：未构建完成（见 §1.1）；由离线规则镜像替代。

## 3. 为什么没有用 `openidea-server --web` 验证插件

实测 `openidea-server` Windows 0.1.63（release 的 `openidea-server-windows-x86_64.gz`）能以 `--web --web-dir <dist>` 起**真实 Web IDE**（`/api/health` 返回 `{"protocol":5,"status":"ok","version":"0.1.63"}`，项目窗口打开）；但该版本：

- `--web` 分支直接 `web_server::run(...)`，`start_plugins()` 只在 stdio/daemon 分支调用；
- `web_server` 只接 `RemotePluginLanguages`，不创建桌面模式的 `PluginHost`；
- 因此 Plugins 对话框显示 “No local plugin packages”，主题菜单只有 5 个内置主题；把 `links.json` 放 `<home>/data/plugins` 或 `<home>/data/remote-plugins` 都无效，日志无插件加载。
- 源码与实测在 0.1.63 和 HEAD(0.1.64) 一致。**这是 Web 模式不支持本地插件主题，不是路径或配置问题。**

`openidea-server --web` 的初始页留证在 `research/verify-harness/01-web-initial.png`（研究目录，不入库）。官方 e2e 工作台是最终用于真实前端渲染验证的路径。

## 4. 本次验证中未改动用户的真实数据

- 未修改 `%APPDATA%\ai.l0ng.openidea` / 用户的 `settings.toml`，未在用户真实的 OpenIDEA 插件目录安装主题。
- 所有实验在隔离的临时 worktree / home 下进行；测试生成的 `.openidea/` 项目状态已从仓库清除。
- 想实际使用：按 README「安装」安装 `dist/wangbz73.trae-code-theme-1.0.1.zip` 并 Apply；**你的真实桌面尚未被改动**。

## 5. 复跑入口

- 离线校验：`node scripts/check-theme.mjs`
- 单元测试：`node --test tests/theme.test.mjs`
- 重新生成设计预览：`node scripts/build-preview.mjs`
- 重新打包：`node scripts/pack.mjs`
- 真实前端渲染的临时 e2e spec / worktree 已在验证后清理；长期保留的证据是带上述说明的截图、`docs/evidence/kotlin-variable-probe.log` 与本记录。

## 6. 发布与插件市场登记（2026-12-30）

### 6.1 市场上架元数据与签名包

- `plugin.toml`：`categories = ["themes"]`、`icon = "assets/icon.svg"`（769 B，纯 SVG；使用允许的元素/属性与本地 `url(#id)` 渐变）、两张 1400×900 PNG 截图（`[[screenshots]]`，各约 120 KiB，alt 130/125 字符）、`engines.openidea = "^1.26"`。`icon`/截图分别需要 API 1.2/1.26；当前稳定版 0.1.64 是 API 1.27、0.1.63 是 API 1.26，均兼容。
- 发布包：`dist/wangbz73.trae-code-theme-1.0.1.oiplugin`（248,517 B；同内容 `.zip`），11 个 zip 条目：
  `plugin.toml`、`LICENSE`、`README.md`、`assets/icon.svg`、两张截图、四份主题/方案 JSON、`SIGNATURE.json`。
- **SHA-256**：`bacee6b0d7a5b3d9d444acd046fa9371ba04cdf363f080668f1ea609f85493e1`（`.oiplugin` 与 `.zip` 相同）。
- **签名摘要**：`a3e083a577e808d7b798641dfd201fe18ff98a9f45e13aa63b38e709e05f6c62`。按 OpenIDEA v0.1.63/v0.1.64 `package.rs` + `ledger.rs`：对 `plugin.toml` + 清单引用的主题/图标/截图文件按路径排序做 BLAKE3（`path\0bytes\0`）；README/LICENSE 在官方 `pack` 里是摘要计算之后才加入，**不参与摘要**。`scripts/sign_package.py verify` 用 Ed25519 公钥验签通过；摘要与签名在重新打 README 前后保持不变，验证了文档不参与摘要。
- **发布者公钥**：`ibyNIEXo9qO0Qgotxp6qDIPCn47tf7zX2XNvGV5iF94=`；私钥保存在仓库外（`D:\workspace\projects\TraeCodeTheme-publisher\wangbz73.key`），未进入 git 或任何发布包。
- 本仓库 `scripts/check-theme.mjs` 校验 manifest/主题/98 token/icon/截图/categories，10/10 测试通过；zip 附 `SHA256SUMS.txt`。
- **官方 CLI 实测（0.1.63 / API 1.26）**：
  - `openidea-plugin check dist/wangbz73.trae-code-theme-1.0.1.oiplugin` → `wangbz73.trae-code-theme 1.0.1 — TraeCodeTheme / code: none (contributions only) / categories: themes / contributes 2 × themes / ok`，exit 0。
  - `openidea-plugin check .` → `ok`，exit 0。
  - `openidea-plugin index <隔离目录>`（带 publisher/key）成功生成索引：`engine: "^1.26"`、`categories: ["themes"]`、`digest: a3e083a5…6c62`，icon 被净化、`screenshots` 生成 2 张图的 bundle（含 alt）。这说明 BLAKE3 摘要、Ed25519 签名与 icon/截图格式均被官方实现接受。

### 6.2 GitHub 发布

- 源码提交：`7bd9beac24af6bb51684a59b015ef6d0a3cd99a3` → https://github.com/wangbz73/TraeCodeTheme （`v1.0.1` tag；`main` 后续可继续前进）。
- Release：https://github.com/wangbz73/TraeCodeTheme/releases/tag/v1.0.1 ，资产 `wangbz73.trae-code-theme-1.0.1.oiplugin`、同名 `.zip`、`SHA256SUMS.txt`。GitHub API 报告资产 digest 与本地 SHA-256 一致（248,517 B，`bacee6b0…93e1`）。
- 旧的 v1.0.0 release 与 tag 已被删除（它从未进入市场索引，删除是为了不保留旧版版权措辞与旧包）；`v1.0.1` 为唯一当前 Release。

### 6.3 OpenIDEA 插件市场登记

- 登记仓库：`l0ng-ai/openidea-plugins`（fork：`wangbz73/traecodetheme-registry`，分支 `add-wangbz73-trae-code-theme`）。fork 原名 `wangbz73/openidea-plugins`，2026-12-30 改名为 `traecodetheme-registry`（避免与上游仓库/插件本体混淆，PR #1272 保持打开，head repo 自动更新）。
- PR：https://github.com/l0ng-ai/openidea-plugins/pull/1272 （作者 `wangbz73`；仅新增 `publishers/wangbz73.toml`、`plugins/wangbz73.trae-code-theme.toml`）。
- 维护者 `l0ng-ai` 于 2026-12-30 12:56Z 对 1.0.0 修订（commit `23dad3b`）**APPROVED**：确认包内 10 个 payload 文件与源码一致、无 capabilities、无可执行代码、SHA-256 正确；又于 **13:35:17Z 对 1.0.1 修订（commit `809a473`）再次 APPROVED**（正文以 “I rechecked TraeCodeTheme 1.0.1 at 7bd9bea” 开头，确认两对 theme/editor scheme 为纯数据、包已更新）。当前 head 的 approval 有效。
- 旧 commit `23dad3b` 的 CI run `52752426745` 于 13:57:41Z 失败：步骤 `Fetch, check and index the packages` 报 `wangbz73.trae-code-theme 1.0.0: https://github.com/wangbz73/TraeCodeTheme/releases/download/v1.0.0/wangbz73.trae-code-theme-1.0.0.oiplugin not found`。原因是 1.0.0 资产随旧 Release 一起被删除；该 run 对应已被替代的旧提交，不影响当前 head。当前 head 的 CI run `52758091753` 后于 17:45:06Z 完成并 **success**。
- `publishers/wangbz73.toml`：`owners = ["wangbz73"]`，`keys = ["ibyNIEXo…iF94="]`；`plugins/wangbz73.trae-code-theme.toml`：`repository`、`version 1.0.1`、Release 包 URL、`sha256 = bacee6b0…93e1`。
- 本地 registry `validate --base origin/main --author wangbz73` 通过，`unittest` 18 项通过。CI（`.github/workflows/registry.yml`）会下载包、校验 SHA-256、运行最新 v0.1.64 官方 `openidea-plugin check`、生成索引并验证发布者签名。
- **按 CI 顺序的本地端到端模拟（隔离 `openidea-registry-mini-101`，官方 CLI 0.1.63 / API 1.26）**：
  - `python scripts/registry.py fetch out`：从 Release URL 下载 `wangbz73.trae-code-theme-1.0.1.oiplugin`（248,517 B），SHA-256 校验通过，写出含 `wangbz73` 公钥的索引骨架；
  - `openidea-plugin check out/…oiplugin` → `ok`，exit 0；
  - `openidea-plugin index out --out out/index.json` → 验签成功，生成 `wangbz73.trae-code-theme 1.0.1 (plugin API ^1.26)`，exit 0；
  - `python scripts/registry.py annotate out/index.json --assets assets.json` → exit 0。
  - 最终索引条目：`id=wangbz73.trae-code-theme`、`name=TraeCodeTheme`、`version=1.0.1`、`publisher=wangbz73`、`engine=^1.26`、`categories=[themes]`、`homepage=https://github.com/wangbz73/TraeCodeTheme`、`digest=a3e083a5…6c62`、`capabilities=[]`、`icon=True`、`screenshots=2`。
  - 说明：该模拟用 0.1.63 CLI；CI 会用最新的 v0.1.64 CLI 再跑，`catalog` 步骤未在 Windows 上模拟（与插件内容无关）。
- **上架条件**：新 publisher 与新 plugin 由维护者人工审核；合并后索引约 1 小时进入 OpenIDEA Release（`plugins-index.json`），IDE 每日同步，设置 › 插件 › 齿轮 › 重新扫描插件可立即拉取。未合并前 OpenIDEA 搜索不到。
- **本地安装签名包被拒（2026-12-30 22:18 实测）**：OpenIDEA 0.1.64 从磁盘安装 `wangbz73.trae-code-theme-1.0.1.oiplugin` 报 `refusing wangbz73.trae-code-theme: unknown publisher "wangbz73"`。源码 `crates/ide-host/src/plugins/market.rs` 的 `signature_problem()` / `verified_publisher()` 会用本地 `market-index.json` 的信任根校验发布者；当时该文件含 289 个发布者、不含 `wangbz73`。即签名有效但发布者未登记；等 PR 合并并刷新索引后即可安装。源码显示未签名的本地包（无 `SIGNATURE.json`，如 `npm run pack` 产物或仓库根目录）允许用户确认后安装；开发链接（`links.json`）也绕过该发布者校验。此前“未合并前可从 Release 安装签名包”的说法已更正。
- **合并与上架（2026-12-31 核对）**：PR #1272 状态 **MERGED**，`mergedAt=2026-12-30T18:13:06Z`、`mergedBy=l0ng-ai`、merge commit `b0eb0962d6ea0e36b3a8d5cb4ac4642964156131`（squash 合入旧 `23dad3b` 与最终 `809a473`）；CI run `52758091753` 于 2026-12-30T17:45:06Z success。`l0ng-ai/openidea` v0.1.64 Release 的 `plugins-index.json`（asset id 975191833，更新于 2026-12-31T01:23:21Z，3,660,178 B）含 **296** 个发布者（包括 `wangbz73`）与 `plugins` 条目 `id=wangbz73.trae-code-theme`、`name=TraeCodeTheme`、`version=1.0.1`、`publisher=wangbz73`、`digest=a3e083a577e808d7b798641dfd201fe18ff98a9f45e13aa63b38e709e05f6c62`、`engine=^1.26`、`categories=["themes"]`、`capabilities=[]`——插件已进入 OpenIDEA 市场索引。
- 截至本记录写入时：本机 OpenIDEA 0.1.64 的 `%APPDATA%\ai.l0ng.openidea\plugins\market-index.json` 仍是旧缓存（289 个发布者、不含 `wangbz73`），需要在 **Plugins → Rescan Plugins** 刷新或重启 IDE；尚未在桌面完成一次成功的市场安装 + Apply。用户 2026-12-31 在浏览器 QQ 邮箱中看到的合并通知（发件人 `l0ng-ai`，主题 `Re: [l0ng-ai/openidea-plugins] Add TraeCodeTheme 1.0.1 (wangbz73.trae-code-theme) (PR #1272)`，正文 `Merged #1272 into main.`）与上述 GitHub 状态一致。
