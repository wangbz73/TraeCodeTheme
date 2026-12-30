# Token 映射与配色设计

本文记录 `TraeCodeTheme · Deep Blue` 与 `TraeCodeTheme · Light` 的 OpenIDEA token 映射与配色设计。**TraeCodeTheme 是仿照 Trae Code（Trae）的代码配色风格、面向 OpenIDEA 独立开发的第三方主题**：不是 Trae 官方产品，也不是从 Trae 的源码、扩展包或主题文件移植而来。下面的映射、JSON、脚本与示例均为本仓库独立编写；如果你要改色或补语言，先看这里。

## 1. 风格参考与配色设计

`TraeCodeTheme` 的配色语言**仿照 Trae Code 的 Deep Blue 与 Light 主题风格**：深蓝灰编辑画布、紫色关键字、蜜桃色函数、薄荷绿字符串、粉色数字、天青类型、暖黄变量、蓝色常量、灰调注释。我们把这些视觉角色重新设计并映射到 OpenIDEA 0.1.63 的语义 token 与编辑器表面，得到两套独立主题：

- **Deep Blue**（深色主主题）：仿照 Deep Blue 的暗色代码配色风格，适合长时间编码。
- **Light**（浅色备选）：仿照 Light 的浅色代码配色风格；对比度特征见 §5。

本仓库**不包含、不依赖、不再分发** Trae / Trae Code 的任何源代码、扩展包、主题 JSON、图标或构建产物；只使用颜色风格参考与角色语义，所有主题文件均由本项目独立编写。Trae、Trae Code 等名称仅用于说明风格参考对象，不代表与权利人有任何关联、赞助或背书。

### 1.1 设计配色表

| 角色 | 对应语法语义（TextMate 风格 scope 示例） | Deep Blue | Light |
| --- | --- | --- | --- |
| 关键字 / 存储修饰符 / 控制流 | `keyword`, `keyword.control`, `storage`, `storage.type`, `storage.modifier` | `#B38CFF` | `#5F36B2` |
| 布尔 / `null` 字面量 | `constant.language` | `#80BBFF` | `#175CE6` |
| 函数声明 / 内建函数 / 调用 | `entity.name.function`, `support.function` | `#F29D79` | `#4078F2` |
| 字符串 / 正则 | `string`, `string.regexp` | `#82D99F` | `#4DA621` |
| 转义 / 字符常量 | `constant.character.escape`, `constant.character` | `#80BBFF` | `#175CE6` |
| 数字 | `constant.numeric` | `#F48CCA` | `#E54595` |
| 类型 / 类 / 命名空间 | `entity.name.type`, `entity.name.class`, `entity.name.namespace`, `support.type`, `support.class` | `#81CFE0` | `#B15EF2` |
| 变量 / 参数 / `this`/`self` | `variable`, `variable.parameter`, `variable.language` | `#DED47E` | `#C99100` |
| 常量 / 枚举成员 | `variable.other.constant`, `variable.other.enummember` | `#80BBFF` | `#986801` |
| 属性 / 对象键 | `variable.other.property`, `meta.object-literal.key` | `#E0E3EE` | `#17181A` |
| 属性名（HTML/XML） | `entity.other.attribute-name` | `#DED47E` | `#17181A` |
| 标签 | `entity.name.tag` | `#F2858C` | `#E24864` |
| 注释 | `comment`（无 `fontStyle`） | `#737780` | `#8393A3` |
| 运算符 | `keyword.operator` | `#D5D8E0` | `#000000` |
| 未匹配标点 | 无规则 → `editor.foreground` | `#D1D3DB` | `#31353A` |
| 无效 | `invalid` | `#CC4B53` | `#CD3131` |
| Markdown 标题 | `markup.heading`（bold） | `#80BBFF` | `#175CE6` |
| 行内代码 | `markup.inline.raw` | `#82D99F` | `#4DA621` |
| 链接 | `markup.underline`（只有下划线） | 沿用正文 `#D1D3DB` | `#31353A` |

参考风格不把注释、常量等设为斜体。OpenIDEA 默认会给 `docstring`、`constant`、`doc-comment`、Markdown URL 加斜体，所以方案文件显式写了 `--syn-comment-style: normal`、`--syn-comment-italic: normal`、`--syn-doc-comment-italic: normal`、`--syn-docstring-italic: normal`、`--syn-constant-italic: normal`、`--syn-function-italic: normal`，以保持这种直立排版。

### 1.2 编辑器颜色

| 角色 | 对应编辑器语义 / 配置键 | Deep Blue | Light |
| --- | --- | --- | --- |
| 编辑器背景 | `editor.background` | `#181D27` | `#FFFFFF` |
| 编辑器前景 | `editor.foreground` | `#D1D3DB` | `#31353A` |
| 光标 | `editorCursor.foreground` / 注册表默认 | `#FFFFFF` | `#000000` |
| 当前行 | `editor.lineHighlightBackground` | `#282B3A` | `#72767B14` |
| 选区 / 非活动选区 | `editor.selectionBackground` / `editor.inactiveSelectionBackground` | `#3579FF47` / `#3A3D41` | `#2F74FF2E` / `#E5EBF1` |
| 行号 / 当前行号 | `editorLineNumber.foreground` / `.activeForeground` | `#979AA4` / `#E0E3EE` | `#72767B` / `#111214` |
| 缩进线 / 活动缩进线 | `editorIndentGuide.background1` / `.activeBackground1` | `#B0C0F414` / `#B0C0F42E` | `#4D6B9917` / `#4D6B995C` |
| 搜索高亮 / 当前结果 | `editor.findMatchHighlightBackground` / `editor.findMatchBackground` | `#DADDE552` / `#515C6A` | `#EA5C0055` / `#A8AC94` |
| 括号匹配背景 | `editorBracketMatch.background` | `#D5D8E03D` | `#72767B3D` |
| 光标下标识符 / 写入 | `editor.wordHighlightBackground` / `.wordHighlightStrongBackground` | `#575757B8` / `#004972B8` | `#72767B3D` / `#0E639C40` |
| 未使用代码 | `editorUnnecessaryCode.opacity: #00000080` 叠在正文上 | `#757881` | `#989A9C` |
| Inlay hint | `editorInlayHint.foreground` | `#969696` | `#969696` |
| 错误 / 警告波浪线 | `editorError.foreground` / `editorWarning.foreground` | `#F14C4C` / `#CCA700` | `#E51400` / `#BF8803` |
| Diff 新增 / 删除行 | `diffEditor.insertedLineBackground` / `diffEditor.removedLineBackground` | `#00A56E47` / `#D02A2347` | `#40B08B1F` / `#E8463A1F` |

说明：查找结果、inlay、诊断波浪线等少数编辑器状态在参考风格中没有独立给出的颜色，本主题采用了与暗/亮色画布适配的合理默认值，属于本项目的设计选择；它们不影响核心语法配色。

## 2. OpenIDEA 语法 token 全表

`*` = 不在 `tokens.css` 的常量列表里，但被 OpenIDEA 0.1.63 的 `src/editor/core/cm/highlight.ts` 通过 `var(--syn-…, var(...))` 真实读取的 **highlight-only token**；它们由插件在 `:root` 上定义后生效。

| OpenIDEA token | Deep Blue | Light | 语义 / 依据 |
| --- | --- | --- | --- |
| `--syn-keyword` | `#B38CFF` | `#5F36B2` | keyword / 控制流 / storage / modifier |
| `--syn-literal` * | `#80BBFF` | `#175CE6` | `true` / `false` / `null` 等；仿照 `constant.language` |
| `--syn-self` | `#DED47E` | `#C99100` | `this` / `self` / `super`；仿照 `variable.language` |
| `--syn-string` | `#82D99F` | `#4DA621` | 字符串 |
| `--syn-docstring` | `#82D99F` | `#4DA621` | Python docstring 按字符串处理（参考风格未单独设 docstring 色） |
| `--syn-escape` | `#80BBFF` | `#175CE6` | 字符串转义、字符常量 |
| `--syn-regexp` | `#82D99F` | `#4DA621` | 正则整体跟随字符串；参考风格会把部分正则分组单独着色，本主题在 OpenIDEA 统一为字符串色 |
| `--syn-number` | `#F48CCA` | `#E54595` | 数字 |
| `--syn-type` | `#81CFE0` | `#B15EF2` | 类 / 接口 / 类型 / 类型参数 |
| `--syn-namespace` | `#81CFE0` | `#B15EF2` | 命名空间与类型同色（仿照 `entity.name.namespace`） |
| `--syn-builtin` | `#DED47E` | `#C99100` | 内建变量（仿照 `support.variable` → 变量黄） |
| `--syn-builtin-type` * | `#81CFE0` | `#B15EF2` | 内建类型（仿照 `support.type` / 原始类型 → 类型青） |
| `--syn-builtin-function` * | `#F29D79` | `#4078F2` | 内建函数（仿照 `support.function` → 函数橙/蓝） |
| `--syn-function` | `#F29D79` | `#4078F2` | 函数声明 |
| `--syn-function-call` | `#F29D79` | `#4078F2` | 函数调用；选择与声明同色（见 §4.1） |
| `--syn-shell-command` | `#F29D79` | `#4078F2` | shell 命令名；参考风格未单独设色，跟随函数调用 |
| `--syn-property` | `#E0E3EE` | `#17181A` | 对象键 / 属性（参考风格的 near-white，不是紫色） |
| `--syn-constant` | `#80BBFF` | `#986801` | 常量变量 / 枚举成员 |
| `--syn-variable` | `#DED47E` | `#C99100` | 普通变量 |
| `--syn-global` | `#DED47E` | `#C99100` | 全局变量；与变量同色 |
| `--syn-param` | `#DED47E` | `#C99100` | 参数；参考风格继承 `variable` |
| `--syn-keyword-arg` | `#DED47E` | `#C99100` | 关键字参数名；仿照参考风格的变量/参数色 |
| `--syn-predefined` | `#DED47E` | `#C99100` | 预定义符号；按参考风格 `support.variable` 近似 |
| `--syn-python-builtin` | `#F29D79` | `#4078F2` | Python 内建函数；仿照 `support.function`（橙色） |
| `--syn-comment` | `#737780` | `#8393A3` | 单行/多行注释；直立 |
| `--syn-doc-comment` | `#737780` | `#8393A3` | 文档注释正文；无独立颜色的推断 |
| `--syn-doc-comment-tag` | `#B38CFF` | `#5F36B2` | 文档注释里的 `@tag`；按参考风格的文档标签语义推断为关键字紫 |
| `--syn-doc-comment-tag-value` | `#737780` | `#8393A3` | 标签值；无规则，落回注释色 |
| `--syn-doc-markup` | `#737780` | `#8393A3` | 文档注释内联标记；无规则，落回注释色 |
| `--syn-annotation` | `#81CFE0` | `#B15EF2` | Java 注解；仿照参考风格把注解归入类型色组 |
| `--syn-decorator` | `#F29D79` | `#4078F2` | Python/TS 装饰器；仿照参考风格的函数色 |
| `--syn-attribute` | `#DED47E` | `#17181A` | HTML/XML 属性名 |
| `--syn-tag` | `#F2858C` | `#E24864` | HTML/XML 标签 |
| `--syn-custom-tag` | `#F2858C` | `#E24864` | Vue 等组件标签；按标签近似 |
| `--syn-punct` | `#D5D8E0` | `#000000` | 运算符；Deep Blue 用参考风格的运算符色，Light 用 `#000000` |
| `--syn-bracket` * | `#D1D3DB` | `#31353A` | 括号；参考风格未单独着色，落回正文色 |
| `--syn-separator` * | `#D1D3DB` | `#31353A` | `,` `;` `:` `.` 等；参考风格未单独着色，落回正文色 |
| `--syn-invalid` | `#CC4B53` | `#CD3131` | 无效字符 |
| `--syn-todo` | `#737780` | `#8393A3` | 参考风格不单独高亮 TODO；保持注释色 |
| `--syn-link` | `#D1D3DB` | `#31353A` | 仿照参考风格：链接只加下划线，沿用正文色 |
| `--syn-markup-heading` | `#80BBFF` | `#175CE6` | Markdown 标题（OpenIDEA 负责加粗） |
| `--syn-markup-code` | `#82D99F` | `#4DA621` | Markdown 行内代码 |
| `--syn-processing-instruction` * | `#80BBFF` | `#175CE6` | XML 处理指令；仿照预处理语义用蓝色 |
| `--syn-rust-macro` * | `#F29D79` | `#4078F2` | Rust 宏；推断跟随函数色 |
| `--syn-rust-self` * | `#DED47E` | `#C99100` | Rust `self`；与通用 self 一致 |
| `--syn-python-fstring` | `#82D99F` | `#4DA621` | f-string 文字部分；参考风格未单独设色 |
| `--syn-python-bytes` | `#82D99F` | `#4DA621` | bytes 字面量；按字符串 |
| `--syn-python-format` | `#80BBFF` | `#175CE6` | 格式说明；推断为转义色 |
| `--syn-java-type-parameter` | `#81CFE0` | `#B15EF2` | Java 类型参数；推断为类型色 |
| `--syn-inline-value` | `#969696` | `#969696` | 内联值；本项目为 inlay 选择的灰阶 |
| `--syn-rainbow-1…5` | `#B38CFF` `#81CFE0` `#82D99F` `#F48CCA` `#F29D79` | `#5F36B2` `#B15EF2` `#4DA621` `#E54595` `#4078F2` | **派生**：参考风格没有 rainbow 角色；本主题从自身色板选了 5 个协调色，仅在用户开启对应高亮时可见 |
| `--syn-bracket-1…3` | `#FFD700` `#DA70D6` `#179FFF` | `#0431FA` `#319331` `#7B3814` | 彩虹括号；Deep Blue 用金/紫/蓝三色，Light 用蓝/绿/棕三色 |
| `--syn-bracket-4…5` | `#FFD700` `#DA70D6` | `#0431FA` `#319331` | 第 4/5 色由前三色循环补齐 |

样式 token（不是颜色）：`--syn-comment-style: normal`、`--syn-comment-italic: normal`、`--syn-doc-comment-italic: normal`、`--syn-docstring-italic: normal`、`--syn-constant-italic: normal`、`--syn-function-italic: normal`、`--syn-doc-comment-tag-effect: none`、`--syn-doc-markup-bg: transparent`。

未在文件中重复声明、由 `tokens.css` 派生自动跟随的语法 token：`--syn-python-local-variable`、`--syn-python-global-variable`、`--syn-python-instance-attribute`、`--syn-python-class-attribute`、`--syn-python-constant`、`--syn-python-property`、`--syn-python-type-parameter`、`--syn-python-predefined-definition`、`--syn-python-predefined-usage`、`--syn-python-nested-function`、`--syn-python-method-call`、`--syn-python-annotation`、`--syn-php-variable`、`--syn-php-function-call`、`--syn-go-*`（保持 Islands 默认）、`--syn-scala-*`（跟随 type/property/variable/param）。如果你只装配色方案而不切主题，请确认基础主题版本有相同的派生关系；完全应用主题最稳妥。

## 3. 编辑器 / 配色方案 token

Deep Blue 与 Light 的 `.scheme.json` 还定义了这些编辑器 token（`--bg-editor` 等 4 个在 `.theme.json` 中，合并后生效）：

| Token | Deep Blue | Light |
| --- | --- | --- |
| `--bg-editor` | `#181D27` | `#FFFFFF` |
| `--bg-editor-gutter` | `#181D27` | `#FFFFFF` |
| `--bg-current-line` | `#282B3A` | `#72767B14` |
| `--border-gutter` | `transparent` | `transparent` |
| `--fg-editor` | `#D1D3DB` | `#31353A` |
| `--caret` | `#FFFFFF` | `#000000` |
| `--fg-line-number` | `#979AA4` | `#72767B` |
| `--fg-line-number-current` | `#E0E3EE` | `#111214` |
| `--bg-editor-selection` | `#3579FF47` | `#2F74FF2E` |
| `--bg-editor-selection-inactive` | `#3A3D41` | `#E5EBF1` |
| `--fg-editor-selection` | `inherit` | `inherit` |
| `--border-indent-guide` | `#B0C0F414` | `#4D6B9917` |
| `--border-indent-guide-active` | `#B0C0F42E` | `#4D6B995C` |
| `--bg-text-search-result` | `#DADDE552` | `#EA5C0055` |
| `--bg-text-search-result-current` | `#515C6A` | `#A8AC94` |
| `--bg-matched-brace` | `#D5D8E03D` | `#72767B3D` |
| `--matched-brace-weight` | `normal` | `normal` |
| `--bg-identifier-under-caret` | `#575757B8` | `#72767B3D` |
| `--bg-identifier-under-caret-write` | `#004972B8` | `#0E639C40` |
| `--fg-identifier-under-caret` | `inherit` | `inherit` |
| `--fg-identifier-under-caret-write` | `inherit` | `inherit` |
| `--fg-unused` | `#757881` | `#989A9C` |
| `--fg-inlay` | `#969696` | `#969696` |
| `--wave-error` | `#F14C4C` | `#E51400` |
| `--wave-warning` | `#CCA700` | `#BF8803` |
| `--editor-error-decoration` | `underline wavy #F14C4C` | `underline wavy #E51400` |
| `--editor-warning-decoration` | `underline wavy #CCA700` | `underline wavy #BF8803` |
| `--editor-warning-background` | `transparent` | `transparent` |
| `--diff-inserted` | `#00A56E47` | `#40B08B1F` |
| `--diff-deleted` | `#D02A2347` | `#E8463A1F` |

## 4. 取舍、近似与未覆盖

### 4.1 声明和调用都着同色

参考风格的函数语义覆盖了 JS/TS/Java/Go/Rust/C#/C++ 常见的函数调用与声明，因此 Deep Blue 下声明和调用都呈 `#F29D79`（Light 都是 `#4078F2`）。Python 的普通函数调用在 TextMate 语法里可能是正文色；本主题为了跨语言一致性选择“调用也着函数色”。如果你更喜欢 Python 调用保持正文色，把 `--syn-function-call` 改成 `--fg-editor` 即可。

### 4.2 内建名称拆成三类

参考风格把函数、类型与变量三类语义分开着色（橙 / 青 / 黄）。OpenIDEA 的高亮实现里除了通用的 `--syn-builtin`，还读取 `--syn-builtin-type` 与 `--syn-builtin-function`。因此本主题把三类分开：分别映射为 `#F29D79` / `#81CFE0` / `#DED47E`（Light：`#4078F2` / `#B15EF2` / `#C99100`）。如果某个语言的 OpenIDEA 语义分析没有走到这两个细分 token，它会回退到 `--syn-builtin`，此时内建类型/函数会显示为黄色而不是理想色。

**真实渲染边界（2026-12-29 实测）**：在官方的纯浏览器 e2e Kotlin fixture（`build.gradle.kts`，没有 Kotlin LSP）里，关键字、字符串、数字、注解、注释与直立样式都按主题生效；但 `fun` 声明名 `list`/`create`、类型名 `OrderController`/`OrderStatus`/`Page`/`OrderDto`、参数与变量实际全部命中 **`--syn-variable`**（`#DED47E`），不是 `--syn-function` 的橙或 `--syn-type` 的青。逐个把 15 个候选变量设为哨兵色验证：只有 `--syn-variable` 能改变这些 span，改 `--syn-builtin` / `--syn-builtin-type` / `--syn-builtin-function` / `--syn-type` / `--syn-function` 都完全无效；改 `--syn-variable` 会让变量、参数、函数名一起变色，无法在该 fixture 中实现“函数橙、类型青、变量黄”。这说明纯前端 Kotlin 语法把三者共同打成 `t.variableName` 一类，不是主题变量没应用或映射错位；不能仅凭这个 fixture 判断桌面 Java/Kotlin 语言服务下如何分类。因此**不要**为了纯浏览器降级路径把 `--syn-builtin` 改成橙色（对这里无效，且会破坏内建变量语义）；若桌面环境下函数/类型仍全黄，需要的是语言语义高亮，或按语言接受这一降级限制。

### 4.3 没有直接对应的类别

| 参考风格角色 | 处理 |
| --- | --- |
| 正则分组嵌套色（`#DED47E` / `#E0E3EE`） | OpenIDEA 只有一个 `--syn-regexp`，统一为字符串色 `#82D99F` / `#4DA621` |
| 类型参数、泛型 | 推断为类型色 |
| 字符串内插 `${}` / f-string 表达式 | OpenIDEA 由 string / tag / 变量等 token 组合；参考风格的粉色定界符没有 1:1 token，只能用近似色 |
| `entity.name.label`（绿） | 没有 label token，OpenIDEA 把它归到 `constant`（蓝）；本主题不强行改写 |
| 预处理器指令（蓝） | 没有独立 token；可落到关键字，或由对应语言的语法插件决定 |
| 参考风格的 rainbow / 语义着色 | 参考风格没有 rainbow 角色；本主题的 `--syn-rainbow-*` 是从自身调色板派生的可选值 |
| 终端 ANSI 16 色 | **未改**：参考风格没有为终端 ANSI 提供专属配色；本主题不擅自重映射，OpenIDEA 终端保持原生 ANSI 调色板 |
| 侧栏、标签、弹窗、状态栏等 UI | **未改**：`kind` 沿用 OpenIDEA Islands 暗/亮基座；只覆盖编辑器画布与代码相关的 editor tokens |
| Diff modified/conflict 等其余 diff token | **未改**：保留 OpenIDEA Islands 默认；仅将 inserted / deleted 两个语义对接到 OpenIDEA 的 diff token |

### 4.4 文档标签、装饰器、注释是推断

参考风格的语法角色并不对 JavaDoc/TSDoc 标签、Python decorator、Java annotation 逐项设色；本主题按语义推断：`@tag` 用关键字紫、装饰器用函数橙、Java 注解用类型青；注释正文与标签值保持注释灰。若你希望文档标签更醒目，可以直接改 `--syn-doc-comment-tag`。

## 5. 对比度实测（WCAG 2.x，先合成 alpha 再算）

依据 `scripts/check-theme.mjs` 的 `contrastReport()`；运行 `npm run check` 可复现。背景：Deep Blue `#181D27`，Light `#FFFFFF`；当前行背景也会单独计算。

### Deep Blue

- **主语法色全部 ≥ 4.5:1**（在当前行 `#282B3A` 上大多也通过；`--wave-error` 作为波浪线装饰，在当前行上 3.93）。
- Deep Blue 设计色中低于 4.5 的普通文字只有：
  - `--syn-comment` / `--syn-doc-comment` / `--syn-doc-markup` / `--syn-doc-comment-tag-value` / `--syn-todo` `#737780`：**3.76**（当前行上 **3.13**）
  - `--syn-invalid` `#CC4B53`：**3.78**（当前行上 **3.14**）
  - `--fg-unused` `#757881`：**3.83**
- 其他参考：`--fg-line-number` 6.01；`--syn-keyword` 6.52；`--syn-tag` 6.84；`--syn-number` 7.60；`--syn-function` 7.94；`--syn-type` 9.59；`--syn-string` 9.95；`--syn-variable` 11.11；正文 11.30；`--syn-property` 13.18。
- 为了保持仿照风格，**没有**擅自提亮注释或无效色。如果你要严格 AA，可以把注释改成约 `#7C818C`（约 4.5:1），但会偏离参考风格。

### Light（保真版，明确不满足 WCAG AA）

Light 设计色在白底上有 30 个主语法 token 低于 4.5:1（含当前行底色时更多）：

| 颜色 | 代表 token | 对白底 | 当前行上 |
| --- | --- | --- | --- |
| `#C99100` | 变量 / 参数 / self / 预定义 | 2.79 | 2.54 |
| `#4DA621` | 字符串 / 正则 / docstring / f-string / 行内代码 | 3.09 | 2.82 |
| `#8393A3` | 注释 / doc 注释 / TODO | 3.15 | 2.87 |
| `#B15EF2` | 类型 / 命名空间 / 注解 / 类型参数 | 3.65 | 3.33 |
| `#E54595` | 数字 | 3.74 | 3.41 |
| `#E24864` | 标签 | 3.93 | 3.58 |
| `#4078F2` | 函数 / 调用 / 装饰器 / 内建函数 | 4.05 | 3.69 |
| `#986801` | 常量 / 枚举成员 | 4.87 | 4.43 |
| `#969696` | inline / inlay 值 | 2.96 | 2.69 |
| `#BF8803` | 警告波浪线 | 3.12 | — |

本仓库保留这些值，是为了保持仿照 Trae Code Light 的配色风格；**不要把 Light 当作无障碍主题采用**。需要浅色且过 AA 时，建议直接修改 `themes/trae-light.scheme.json`：加深变量/字符串/函数色到 4.5 以上，或改用 Deep Blue。

## 6. 验证依据

- 主题插件规范：OpenIDEA `v0.1.63`（API 1.26.0）的 `crates/ide-extension/src/manifest.rs`、`crates/ide-host/src/plugins/theme.rs`、`docs/zh/plugins/guides/themes.mdx`，以及 `src/styles/tokens.css` 全量 549 个变量。
- 高亮映射：OpenIDEA `v0.1.63` 的 `src/editor/core/cm/highlight.ts`（`--syn-*` 的实际消费点，含 13 个 highlight-only token）。
- 风格参考：Trae / Trae Code 的 Deep Blue 与 Light 代码配色风格（仅作风格参考；本仓库不包含其任何源码、扩展包或主题文件）。
- 自动检查：`npm run check`、`npm test`；以及独立的 OpenIDEA 0.1.63 规则镜像校验（0 error / 0 warning）。
- **真实前端渲染**：OpenIDEA 0.1.63 官方 e2e 工作台（真实 workbench + CodeMirror）中，通过 `applyPluginTheme()` 注入本仓库两份主题 JSON 后截图并断言：背景/前景/gutter 与 `:root` 语法变量一致；关键字、字符串、数字、注解、注释颜色及直立样式通过。测试 `1 passed`。截图 `screenshots/openidea-{deep-blue,light}-verified.png`。这是前端渲染验证，**不是**桌面 `plugin.toml` 安装验证，也不是 Kotlin LSP 语义映射验证。
- 设计预览：`preview/index.html` 用本仓库 JSON 驱动，截图在 `screenshots/design-preview-*.png`；**它是按 token 语义做的渲染模拟，不是 OpenIDEA 实机截图**。其中橙函数/青类型代表有语义分类时的目标观感，不代表纯浏览器 Kotlin fixture 的降级结果。
- 哨兵实验记录：[`docs/evidence/kotlin-variable-probe.log`](./evidence/kotlin-variable-probe.log)（`PROBE_JSON` 完整输出）；说明“纯浏览器 Kotlin fixture 的变量/函数/类型共用 `--syn-variable`”。综合验证边界见 [docs/VERIFICATION.md](./VERIFICATION.md)。
- 尚未验证：在桌面 OpenIDEA 的 Plugins 页通过 `plugin.toml` 安装/应用；桌面 Java/Kotlin 语言服务下的函数/类型语义分类。`openidea-server --web` 0.1.63 不启动 `PluginHost`，Plugins 页面无本地包，不能用于验证插件安装。

## 7. 声明

Trae、Trae Code、Trae CN、OpenIDEA 及其标识归各自权利人所有。TraeCodeTheme 是独立开发的第三方社区主题，与字节跳动 / Trae 团队、OpenIDEA 作者均无从属、赞助或背书关系。本主题的配色语言仿照 Trae Code 的代码配色风格设计，但主题 JSON、token 映射、脚本、文档与示例均为本仓库独立编写；仓库不包含 Trae 的源代码、扩展包、主题文件或构建产物，名称仅用于说明风格参考对象。若权利人认为名称或风格引用不妥，请开 issue 联系，我们会及时调整。
