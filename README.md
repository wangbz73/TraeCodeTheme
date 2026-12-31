# TraeCodeTheme

**TraeCodeTheme**（也写作 `traecodetheme`）是一款**仿照 Trae Code 的代码配色风格、面向 OpenIDEA 独立开发的第三方主题**（`plugin.toml` + 主题 JSON）。它不是 Trae 官方产品或主题移植，不包含 Trae 的源代码、扩展包或主题文件；没有 WebAssembly、没有构建步骤、不申请任何权限。

> **命名说明**：插件清单 `name`、主题名、GitHub 主仓库都叫 **TraeCodeTheme**；用于向 OpenIDEA 社区登记仓库提交 PR 的 fork 叫 `wangbz73/traecodetheme-registry`，它只是登记仓库的副本，不是插件本体。

![OpenIDEA 0.1.63 真实前端中的 TraeCodeTheme · Deep Blue](./screenshots/openidea-deep-blue-verified.png)

> 上图是 **OpenIDEA 0.1.63 的真实前端渲染**：在隔离的官方 e2e 工作台（真实 workbench + 真实 CodeMirror + `themeRuntime.applyPluginTheme()`）里加载本仓库的两份主题 JSON 后截图，不是设计稿。Light 的真实前端截图见[下方](#真实前端渲染与验证边界)。
>
> 离线**设计预览**（Java / TypeScript / Python 多语言示例，已标注为模拟）见：[Deep Blue](./screenshots/design-preview-deep-blue.png) · [TypeScript](./screenshots/design-preview-deep-blue-ts.png) · [Python](./screenshots/design-preview-deep-blue-py.png) · [Light](./screenshots/design-preview-light.png)。

## 包含什么

- **`TraeCodeTheme · Deep Blue`**（`dark`）：主主题，仿照 Trae Code 的 Deep Blue 暗色代码配色风格设计。紫色关键字、蜜桃色函数、薄荷绿字符串、粉色数字、天青类型、暖黄变量、蓝色常量、灰调注释。
- **`TraeCodeTheme · Light`**（`light`）：仿照 Trae Code 的 Light 浅色代码配色风格设计。白底、紫关键字、蓝函数、金橙变量、绿色字符串；部分设计色对比度偏低，见[对比度](#对比度与可访问性)。
- **只改代码，不动界面**：只覆盖编辑器画布、语法、diff 与编辑器状态相关的 token；侧栏、标签页、菜单、按钮等 OpenIDEA Islands UI 保持原样（明暗随主题 `kind` 切换）。终端 ANSI 调色板同样保持原生。
- **98 个合并 token**（60 个语法色 + 8 个样式/效果 + 30 个编辑器与诊断 token），含 OpenIDEA 高亮层实际读取、但未写进 `tokens.css` 的 highlight-only token：`--syn-literal`、`--syn-builtin-type`、`--syn-builtin-function`、`--syn-bracket`、`--syn-separator` 与一组关闭默认斜体的样式 token。
- 3 个可直接在 OpenIDEA 打开的示例文件（Java / TypeScript / Python）、可交互的离线预览页、校验 / 测试 / 打包脚本与完整配色设计说明。

## 配色一眼看

本主题采用的设计配色（仿照 Trae Code 的代码配色风格，重新映射到 OpenIDEA 的语法与编辑器 token）：

| 代码角色 | Deep Blue | Light |
| --- | --- | --- |
| 关键字 / 控制流 | `#B38CFF` | `#5F36B2` |
| 函数 / 调用 | `#F29D79` | `#4078F2` |
| 字符串 | `#82D99F` | `#4DA621` |
| 数字 | `#F48CCA` | `#E54595` |
| 类型 / 命名空间 | `#81CFE0` | `#B15EF2` |
| 变量 / 参数 / `self` | `#DED47E` | `#C99100` |
| 常量 / 枚举 | `#80BBFF` | `#986801` |
| 属性 / 对象键 | `#E0E3EE` | `#17181A` |
| 标签 | `#F2858C` | `#E24864` |
| 注释 | `#737780` | `#8393A3` |
| 编辑器背景 | `#181D27` | `#FFFFFF` |
| 当前行 | `#282B3A` | `#72767B14` |
| 选区 | `#3579FF47` | `#2F74FF2E` |

完整 98 个合并 token 的逐项取值、来源与推断程度见 **[docs/TOKEN-MAPPING.md](./docs/TOKEN-MAPPING.md)**。

## 安装

要求 **OpenIDEA 0.1.63+**（插件 API 1.26；图标和插件页截图需要 1.26）。最新稳定版 0.1.64 使用 API 1.27，`engines.openidea = "^1.26"` 兼容两者。插件没有 WebAssembly、不申请任何权限。

### 方式一：在 OpenIDEA 插件市场安装（推荐）

1. 打开 OpenIDEA，`Ctrl+Alt+S` → **Plugins / 插件** → **Marketplace / Available（插件市场）**。
2. 搜索 **`TraeCodeTheme`**（或 `traecodetheme`、`Trae Deep Blue`；插件 id：`wangbz73.trae-code-theme`，发布者 `wangbz73`）。
3. 打开插件页，点 **Install / 安装**（包由发布者密钥签名，展示真实插件截图）。
4. 插件详情 **Themes** → 对 `TraeCodeTheme · Deep Blue`（或 `Light`）点 **Apply / 应用**；也可以到 **Appearance → Theme** 选择。

市场索引来自社区登记仓库 [`l0ng-ai/openidea-plugins`](https://github.com/l0ng-ai/openidea-plugins)。本插件的登记 PR **#1272** 已于 2026-12-30T18:13:06Z 合并；`l0ng-ai/openidea` v0.1.64 Release 的 `plugins-index.json`（2026-12-31T01:23:21Z 更新）已收录发布者 `wangbz73` 与本插件 `TraeCodeTheme` 1.0.1。若本机列表还没出现，到 **Plugins** 齿轮菜单点 **Rescan Plugins / 重新扫描插件** 或重启 IDE 刷新本地缓存即可；IDE 平时也会每天自动同步一次。

### 方式二：从 GitHub Release 获取已签名包（需发布者已被市场信任）

> **说明（2026-12-30 实测，现已解决）**：OpenIDEA 从磁盘安装前会用市场索引校验发布者。`wangbz73` 尚未登记时，安装签名包会报 `refusing wangbz73.trae-code-theme: unknown publisher "wangbz73"`——这不是包损坏或签名无效，而是发布者不在信任根里。PR #1272 合并、索引更新后，`wangbz73` 已在信任根中；若本机仍报这个错，请先在 **Plugins → Rescan Plugins** 刷新索引（或重启 OpenIDEA）。想不刷新索引就本地试用，也可以用方式三的未签名包或方式四/五的源码方式。

1. 打开 [TraeCodeTheme v1.0.1 Release](https://github.com/wangbz73/TraeCodeTheme/releases/tag/v1.0.1)，下载 `wangbz73.trae-code-theme-1.0.1.oiplugin`（或其同内容签名 `.zip`）。
2. `Ctrl+Alt+S` → **Plugins / 插件** → 右上角齿轮 → **Install Plugin from Package File… / 从插件包文件安装…**，选择刚下载的文件。
3. 在插件列表选中 **TraeCodeTheme** → 详情 **Themes** → 对 `TraeCodeTheme · Deep Blue`（或 `Light`）点 **Apply / 应用**。立即换色，无需重启；切回可用 **Use Default Theme** 或换回内置主题。

Release 包带 `SIGNATURE.json`，由发布者 `wangbz73` 的 Ed25519 发布密钥签名；`wangbz73.key` 私钥不在仓库中。

### 方式三：本地源码 / 自打包

OpenIDEA 0.1.63（Windows 本机实测 `0.1.63` / Build `7e204e1`）接受纯数据主题插件。仓库默认不追踪二进制包，可自己构建：

```bash
npm run pack
# 生成未签名的 dist/wangbz73.trae-code-theme-1.0.1.{zip,oiplugin}
```

`npm run pack` 产出的是**未签名**包（无 `SIGNATURE.json`）。按 OpenIDEA 0.1.63/0.1.64 源码，从磁盘安装未签名包是允许的（会显示未签名提醒，由用户确认）；而带签名但发布者未登记的包会被直接拒绝。因此上架前想本地试用，用未签名包即可；签名版用于发布与市场登记。

需要**已签名**发布包时（私钥只应放在仓库外，切勿提交）：

```bash
pip install blake3 cryptography
python scripts/sign_package.py keygen /path/to/wangbz73.key   # 仅首次；妥善保管
python scripts/sign_package.py sign \
  dist/wangbz73.trae-code-theme-1.0.1.oiplugin \
  --key /path/to/wangbz73.key --publisher wangbz73 \
  --out dist/wangbz73.trae-code-theme-1.0.1.oiplugin \
  --zip-out dist/wangbz73.trae-code-theme-1.0.1.zip
```

`scripts/sign_package.py` 按 OpenIDEA v0.1.63 `package.rs` / `ledger.rs` 的格式实现（BLAKE3 摘要 + Ed25519）；发布时也会用官方 `openidea-plugin check` 交叉验证。`dist/` 下已随交付生成签名版。

### 方式四：从源码文件夹安装

1. 同上打开 **Plugins / 插件** → 齿轮 → **Install Plugin from Disk… / 从磁盘安装插件…**。
2. 选择**本仓库根目录**（含有 `plugin.toml` 的目录，不要选 `themes/`）。
3. 后续 Apply 步骤同上。安装的是**副本**（`%APPDATA%\ai.l0ng.openidea\plugins\wangbz73.trae-code-theme\1.0.1\`）；改源码后需要重新安装或升版本。

### 方式五：开发时链接源码（改完自动重载）

如果本机有 `openidea-plugin` 命令行（`cargo install --locked --git https://github.com/l0ng-ai/openidea --tag v0.1.63 ide-host --bin openidea-plugin`）：

```powershell
openidea-plugin check .
openidea-plugin link .
```

没有 CLI 也可以手工写 `<OpenIDEA 用户数据>/plugins/links.json`（Windows 为 `%APPDATA%\ai.l0ng.openidea\plugins\links.json`）：

```json
{ "paths": ["D:/workspace/projects/TraeCodeTheme"] }
```

然后在 OpenIDEA 打开 **Settings › Plugins** 或点齿轮里的 **Rescan Plugins / 重新扫描插件**，在插件详情里 Apply。链接的插件会监听目录并在保存后自动重载换色；**不要**直接改 `plugins/<id>/<version>/` 里的已安装副本。取消链接可执行 `openidea-plugin unlink .` 或从 `links.json` 移除路径。

### 只应用编辑器配色

如果只想把代码配色叠在你当前的界面主题上：在 **Settings › Editor › Color Scheme / 设置 › 编辑器 › 配色方案** 选带插件名的 `TraeCodeTheme · Deep Blue`（或 Light），而不是切整个 UI 主题。主题默认值会跟随当前主题。本主题的适用范围是编辑器；UI 不被它修改，这是设计目标，不是主题没生效。

## 验证

| 检查项 | 状态与方法 |
| --- | --- |
| 风格与配色设计 | ✅ 仿照 Trae Code 的 Deep Blue / Light 风格独立设计；每个 token 的语义、取值与设计理由记录在 `docs/TOKEN-MAPPING.md` |
| OpenIDEA 主题插件规则 | ✅ 通过本仓库 `npm run check` 与独立的 0.1.63 规则镜像：`id`/semver/`engines.openidea = "^1.26"`、主题/方案 JSON、98 个 token、值安全、512 上限、路径约束；另检查 icon（SVG ≤16 KiB、无脚本/外链）、2 张截图（PNG ≤1 MiB、≤4096px、alt）与 categories |
| 主题结构 / 调色板 / 斜体 / 对比度测试 | ✅ `npm test`（Node 内置测试器，零依赖） |
| **OpenIDEA 0.1.63 真实前端渲染** | ✅ 官方 e2e 工作台（Vite + Playwright + 系统 Chrome）+ 真实 `applyPluginTheme()`，`1 passed`。实测 `.cm-editor` 背景/前景/gutter 与 `--syn-*` 计算值等于 JSON；关键字 `#B38CFF`、字符串 `#82D99F`、数字 `#F48CCA`、注解 `#F29D79`、注释 `#737780` 且 `font-style: normal`（直立）。截图：[Deep Blue](./screenshots/openidea-deep-blue-verified.png) · [Light](./screenshots/openidea-light-verified.png)。**这是前端渲染验证，不是桌面 Plugins 安装验证**。 |
| 离线设计预览 | ✅ `screenshots/design-preview-*.png` 4 张，由真实主题 JSON + 本仓库按 OpenIDEA token 语义写的模拟渲染生成，**页内明确标注不是实机截图** |
| 发布包与签名 | ✅ Release 包由 `scripts/sign_package.py` 按 `package.rs`/`ledger.rs` 规则生成：BLAKE3 摘要 + Ed25519 `SIGNATURE.json`，包含 `plugin.toml`、主题、icon、2 张截图、README、LICENSE 共 11 个条目；本仓库独立验签通过（发布者公钥 `ibyNIEXo9qO0Qgotxp6qDIPCn47tf7zX2XNvGV5iF94=`，私钥不在仓库） |
| OpenIDEA 插件市场上架 | ✅ 已上架：登记 PR [#1272](https://github.com/l0ng-ai/openidea-plugins/pull/1272) 于 2026-12-30T18:13:06Z 合并（merge commit `b0eb096`），CI run `52758091753` success；`l0ng-ai/openidea` v0.1.64 Release 的 `plugins-index.json`（2026-12-31T01:23:21Z 更新）含发布者 `wangbz73`（296 个发布者）与 `wangbz73.trae-code-theme` 1.0.1（digest `a3e083a5…6c62`）。**本机 OpenIDEA 的缓存当时仍是旧索引（289 个发布者、不含 `wangbz73`），需点 Rescan Plugins 或重启刷新**；合并前从磁盘安装签名包被拒的 `unknown publisher` 问题随索引更新解决 |
| 桌面 Plugins 安装 / 插件发现 / 桌面窗口截图 | ⚠️ 部分验证：合并前用户在本机 OpenIDEA 0.1.64 从磁盘安装已签名包被拒（`unknown publisher "wangbz73"`，见方式二），原因是本地市场索引还没包含该发布者；尚未完成一次成功的桌面安装与 Apply，也未在桌面窗口截图。`openidea-server --web`（0.1.63）不启动插件宿主，不能用于验证 `plugin.toml` 安装。 |
| 各语言完整语义角色 | ⚠️ 纯浏览器 Kotlin fixture 没有 Kotlin LSP：`fun` 名、类型名、参数与变量共用同一 CSS 类，只命中 `--syn-variable`（`#DED47E`），不是主题为有语义标注时准备的橙 `#F29D79` / 青 `#81CFE0`。哨兵实验确认：改 `--syn-builtin*` 对其他名字完全无效，改 `--syn-variable` 会让它们一起变色（无法在该 fixture 中区分函数/类型/变量）。Java/Kotlin 桌面语言服务下是否走 `--syn-function` / `--syn-type` 仍待确认。 |

**这意味着什么**：真实 OpenIDEA 0.1.63 前端已经实际消费了本仓库的主题，编辑器背景、前景、语法色变量与直立注释都按预期生效，截图可复核。现在主要剩两件事需要在桌面确认：① 在桌面 Plugins 页面安装 `plugin.toml` 并点 Apply 的完整链路（本仓库已按 0.1.63 规则镜像校验并通过，但没在桌面实际点过）；② 不同语言的语义高亮是否把函数/类型/内建名分到理想 token（纯浏览器 fixture 只能验证到关键字/字符串/数字/注解/注释）。若 Apply 后与你预期有差异，最可能是某语言把某类名称归入了不同 `--syn-*`（参见映射文档 §4），欢迎带语言与截图反馈。

### 真实前端渲染与验证边界

| Deep Blue（Kotlin fixture） | Light（Kotlin fixture） |
| --- | --- |
| ![OpenIDEA 0.1.63 真实前端 · Deep Blue](./screenshots/openidea-deep-blue-verified.png) | ![OpenIDEA 0.1.63 真实前端 · Light](./screenshots/openidea-light-verified.png) |

- 环境：OpenIDEA `v0.1.63` 源码 + 官方 e2e 纯浏览器工作台（`vite --port 1450`，Playwright + 系统 Chrome，1400×900）。**没有**启动桌面窗口，也**没有**通过 `plugin.toml` 安装/发现流程。
- 注入方式：一个临时 e2e spec（不随仓库分发）用官方 `openFromTree(page, "build.gradle.kts")` 打开编辑器，读取本仓库的 `.theme.json` + `.scheme.json` 合并为 tokens，调用官方 `/src/features/plugins/themeRuntime.ts` 的 `applyPluginTheme({ pluginId: "wangbz73.trae-code-theme", theme: { … } })` 和 `setTheme(kind)`，然后断言并截图；测试结果 `1 passed (13.3s)`。
- 已验证的计算值：Deep Blue `.cm-editor` 背景 `rgb(24, 29, 39)`（`#181D27`）、前景 `rgb(209, 211, 219)`（`#D1D3DB`）、gutter `#181D27`；Light 背景 `rgb(255,255,255)`、前景 `#31353A`。`--syn-keyword`、`--syn-function`、`--syn-number`、`--syn-string` 等 `:root` 变量与 JSON 完全一致；注释 `font-style: normal`、`font-weight: 400`。
- **边界**：该 fixture 没有 Kotlin LSP，编辑器走纯前端语法降级路径，`list`/`create`、`OrderController`/`OrderStatus`、参数、局部变量共用同一个 CSS 类，全部只命中 `--syn-variable`（`#DED47E`），不是主题期望的 `--syn-function` 橙 / `--syn-type` 青。我们逐个把 15 个候选变量设为哨兵色验证：只有 `--syn-variable` 能改变这些 span，改 `--syn-builtin*` 完全无效；若改成橙/青，则变量/参数/函数名会一起变色，**无法在该 fixture 里区分“函数橙、类型青、变量黄”**。这是纯前端 Kotlin 语法分类（`t.variableName`）的结果，不是主题变量映射错位；真实 Java/Kotlin 桌面语言服务下是否理想尚未确认。离线设计预览里的橙函数与青类型是按 OpenIDEA `highlight.ts` 的语义角色模拟的**目标观感**，不是这一张真实降级路径的复刻。探针原始输出在 [docs/evidence/kotlin-variable-probe.log](./docs/evidence/kotlin-variable-probe.log)，完整记录见 [docs/VERIFICATION.md](./docs/VERIFICATION.md)。
- **Web server 不能用于验证插件**：`openidea-server --web` 0.1.63 能起真实 Web IDE（`/api/health` → `{"version":"0.1.63","status":"ok"}`），但该模式不创建 `PluginHost`（`server.rs` 的 `--web` 分支直接退出，`start_plugins` 只在 stdio/daemon 分支调用），Plugins 页面显示“No local plugin packages”。因此不能通过 `links.json` 在 Web 模式验证本插件，这不是路径配置问题。
- 复跑所需 Rust/前端构建与临时 spec 在 `%TEMP%` 的 worktree 中，现已清理；长期验证脚本只有 `scripts/check-theme.mjs` / `tests/` 与预览脚本。

### 自己复跑

```bash
npm run check       # 契约校验 + 对比度报告
npm test            # 配色一致性、主题覆盖、WCAG 与辅助函数测试
npm run preview     # 用 preview/content.json + 两个真实主题重新生成 preview/index.html
npm run pack        # 生成未签名 dist/wangbz73.trae-code-theme-1.0.1.{zip,oiplugin}
npm run verify      # check + test + pack（不含签名）
```

`preview/content.json` 是已提交的预分词结果；若修改了 `examples/`，可选安装 Pygments 后重新生成：`pip install pygments && python scripts/tokenize_preview.py && npm run preview`。浏览器打开 `preview/index.html`，可切 Deep Blue / Light，点标签或左侧文件切 Java / TypeScript / Python；也可用 `?theme=trae-light&file=python` 预选。图中右侧“语法色 / 编辑器画布”检视面板是**预览页自己的图例**，不属于 OpenIDEA，也不会被装进插件包。

> 环境提示：如果 Node 26 在受限沙箱里写文件报 `EPERM`，改用 Node 24 LTS 重跑 `preview` / `pack` 即可；本仓库的 `preview/index.html` 与 `dist/` 已随交付生成，校验与测试（`check` / `test`）不依赖写文件。

## 对比度与可访问性

`npm run check` 会给出完整列表（含当前行背景）。摘要：

- **Deep Blue**：主语法色全部 ≥ 4.5:1。只有设计配色里的注释 `#737780`（3.76）、无效字符 `#CC4B53`（3.78）、未使用文本 `#757881`（3.83）低于 AA；为保持仿照风格，**没有**擅自提亮。
- **Light（仿照风格）**：Light 设计色在白底上有 **30 个主语法 token** 低于 4.5:1——变量 `#C99100` 2.79、字符串 `#4DA621` 3.09、注释 `#8393A3` 3.15、类型 `#B15EF2` 3.65、数字 `#E54595` 3.74、标签 `#E24864` 3.93、函数 `#4078F2` 4.05，常量 `#986801` 在当前行上 4.43。它**不是无障碍主题**；需要浅色且严格 AA，请自行调整 Light scheme 或改用 Deep Blue。详见 [docs/TOKEN-MAPPING.md §5](./docs/TOKEN-MAPPING.md#5-对比度实测wcag-2x先合成-alpha-再算)。

## 配色设计、取舍与声明

- **风格参考**：配色语言仿照 **Trae Code 的 Deep Blue / Light 风格**；`Deep Blue` 是深色主主题，`Light` 为浅色备选。本主题是独立实现，与 Trae 官方无从属或授权关系，详见下方声明。
- **设计选择**：`--syn-function-call` 与 `--syn-function` 同为橙色/蓝色（仿照参考风格中调用与声明同色的观感）；内建类型、内建函数、内建变量分别落到青、橙、黄；注释/常量/docstring 保持直立，不继承 OpenIDEA 默认斜体。
- **近似项**：文档标签、装饰器、Java 注解、预处理器、rainbow、彩虹括号中，有部分是依据相邻 scope 或自身调色板派生（文档中逐项标注“推断/派生”）；它们不影响主语法配色，可按需覆盖。
- 未改 UI chrome、终端 ANSI、diff modified/conflict 等没有明确风格参考依据的部分。完整列表见 [docs/TOKEN-MAPPING.md §4](./docs/TOKEN-MAPPING.md#4-取舍近似与未覆盖)。

### 声明

Trae、Trae Code、Trae CN、OpenIDEA 及其标识归各自权利人所有。TraeCodeTheme 是独立开发的第三方社区主题，与字节跳动 / Trae 团队、OpenIDEA 作者均无从属、赞助或背书关系。本主题的配色语言仿照 Trae Code 的代码配色风格设计，但主题 JSON、token 映射、脚本、文档与示例均为本仓库独立编写；仓库不包含 Trae 的源代码、扩展包、主题文件或构建产物，名称仅用于说明风格参考对象。若权利人认为名称或风格引用不妥，请开 issue 联系，我们会及时调整。

## 开发与目录

```text
.
├─ plugin.toml                          # OpenIDEA 主题插件清单（数据插件，无 wasm / 无权限）
├─ themes/
│  ├─ trae-deep-blue.theme.json         # UI 层：仅编辑器画布 4 个 token
│  ├─ trae-deep-blue.scheme.json        # 语法 + 编辑器方案，94 个 token
│  ├─ trae-light.theme.json
│  └─ trae-light.scheme.json
├─ examples/                            # 可实际打开的 Java / TS / Python 示例
├─ preview/                             # 离线交互预览：index.html（自包含）+ content.json
├─ screenshots/                         # 2 张真实前端 e2e 截图 + 4 张离线设计预览截图
├─ scripts/
│  ├─ check-theme.mjs                   # 离线校验器（规则镜像 + token allowlist + 对比度）
│  ├─ openidea-tokens.json              # 0.1.63 的 549 个 tokens.css 变量 + 13 个 highlight-only token
│  ├─ build-preview.mjs                 # 真实主题 JSON + content.json → preview/index.html
│  ├─ tokenize_preview.py               # 可选：用 Pygments 重生成 preview/content.json
│  ├─ preview-template.html             # 预览页模板
│  ├─ pack.mjs                          # 纯 Node 生成未签名 .zip / .oiplugin
│  └─ sign_package.py                   # BLAKE3 + Ed25519 发布者密钥/签名/验签
├─ assets/icon.svg                      # 市场/插件列表图标（≤16 KiB）
├─ tests/theme.test.mjs                 # node:test 测试
├─ docs/
│  ├─ TOKEN-MAPPING.md                  # 全量映射、依据、近似项、对比度
│  ├─ VERIFICATION.md                   # 实测通过项、未确认项与证据边界
│  └─ evidence/kotlin-variable-probe.log
├─ LICENSE                              # MIT
└─ README.md
```

运行依赖只有 Node（开发 / 打包 / 校验）；预览已提交，无需联网或安装依赖。`scripts/tokenize_preview.py` 可选，依赖 Pygments；发布签名需 Python 3.11+ 与 `blake3`、`cryptography`（见“方式三”）。

### 可选：用官方 CLI 校验

本机没有 `openidea-plugin`；可从 v0.1.63 tag 构建（需要 Rust ≥ 1.97；PATH 上旧版 1.95 会因依赖 MSRV 失败）：

```bash
cargo install --locked --git https://github.com/l0ng-ai/openidea --tag v0.1.63 ide-host --bin openidea-plugin
openidea-plugin check .
```

Windows PowerShell 用 `npm run check` 已能在离线环境完成结构、安全与覆盖检查，无需安装 Rust。

## 已知限制

- **不重绘 OpenIDEA 界面**：侧栏、标签栏、弹窗、终端仍用 Islands 原生色；这是为了只改变代码观感，而不是整体复刻 Trae 界面。想连界面一起换，可在 `trae-*.theme.json` 中扩展 UI token（需自行核对对比度与布局），不属于本仓库承诺。
- **没有桌面 Plugins 安装和桌面窗口截图**：真实前端渲染已由官方 e2e 工作台验证（见上），但没有在桌面 IDE 里点击安装插件；同时纯浏览器 Kotlin fixture 的降级语法把函数/类型/参数/变量都打成 `--syn-variable`（`#DED47E`）。如果你在桌面里看到 `fun`/类型仍是黄色，这是语言服务/降级分类差异而不是 CSS 没加载；纯前端这一份 fixture 无法区分三者，真实桌面若也如此，需要按语言补语义高亮或调整映射，而不是改 `--syn-builtin*`。
- 语法角色映射以 OpenIDEA 0.1.63 的 `highlight.ts` 与 549 个 token 为准；后续版本若重命名/新增内部 highlight-only token，退回使用 `--syn-punct`/默认色即可，不会让主题不可加载（未知 token 在 `tokens.css` 之外由 `var()` 读取，主题会忽略未使用项）。
- Python、PHP、Scala、Go 的细分角色有部分继承 OpenIDEA 默认派生关系；不同语言服务可能把某些名称归入不同 token，详见映射文档。
- Light 不是 AA 主题；Deep Blue 的注释/无效/未使用文本亦沿用设计配色，见对比度。
- GitHub Release 的 `.oiplugin`/`.zip` 已由发布者密钥签名；`npm run pack` 本地生成的则是未签名开发包，OpenIDEA 会提示未知发布者。`dist/` 默认不纳入 git，签名发布流程见“方式三”。

## License

本仓库代码、文档与主题映射采用 [MIT](./LICENSE)。配色语言仅作风格参考；Trae、Trae Code 与 OpenIDEA 的权利归各自所有者（见声明）。
