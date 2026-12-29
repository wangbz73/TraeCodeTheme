# TraeCodeTheme

开源版「IDEA 代码配色」主题，为 Trae（以及任何 VS Code 系编辑器）提供一套仿 JetBrains IDEA 的语法高亮。

设计原则：**只改代码里的颜色，不动编辑器界面。**

## 特性

- 两套配色：`TraeCodeTheme IDEA Dark`（仿 Darcula）、`TraeCodeTheme IDEA Light`（仿 IntelliJ Light）
- 只定义 `tokenColors`，`colors` 留空，标题栏、侧边栏、状态栏、活动栏等 UI 区域全部走编辑器自身的默认配色
- `semanticHighlighting: true`，在支持语义高亮的语言里，类/方法/字段按 IDEA 的语义着色
- 覆盖 Java、Kotlin、TypeScript / JavaScript、Python、Go、Rust、C / C++、JSON、HTML、CSS、Markdown、Diff

## 配色表

| Token | Dark（Darcula） | Light（IntelliJ） |
| --- | --- | --- |
| 默认文字 | `#A9B7C6` | `#000000` |
| 关键字 / 存储修饰符 | `#CC7832` | `#0033B3` |
| 字符串 | `#6A8759` | `#067D17` |
| 数字 | `#6897BB` | `#1750EB` |
| 注释 | `#808080` | `#8C8C8C` |
| 方法与函数 | `#FFC66D` | `#00627A` |
| 字段 / 属性 | `#9876AA` | `#871094` |
| 常量 | `#9876AA` 斜体 | `#871094` 斜体 |
| 注解 / 装饰器 | `#BBB529` | `#9E880D` |
| this / super | `#94558D` | `#0033B3` |
| HTML / XML 标签 | `#E8BF6A` | `#0033B3` |

## 安装

### 方式一：从源码安装（开发调试）

```bash
git clone https://github.com/wangbz73/TraeCodeTheme.git
```

把整个目录复制到扩展目录后重启：

- Windows：`%USERPROFILE%\.trae-cn\extensions\trae-code-theme-0.1.0`（Trae）/ `%USERPROFILE%\.vscode\extensions\` （VS Code）
- macOS / Linux：`~/.trae-cn/extensions/trae-code-theme-0.1.0` / `~/.vscode/extensions/trae-code-theme-0.1.0`

然后 `Ctrl+K Ctrl+T`（macOS：`Cmd+K Cmd+T`）选择 `TraeCodeTheme IDEA Dark` 或 `TraeCodeTheme IDEA Light`。

### 方式二：打包成 VSIX

```bash
npx @vscode/vsce package
```

在 Trae / VS Code 的扩展面板里选择「从 VSIX 安装」，选中生成的 `trae-code-theme-0.1.0.vsix`。

## 已知限制

VS Code / Trae 的主题机制是「整套配色整体切换」，主题无法继承用户当前主题的 UI 配色。本主题的做法是 `colors` 字段完全留空，未声明的 UI 颜色回退到编辑器该明暗模式下的内置默认值，所以外观最接近原生界面；但如果你原本用的是第三方深色主题，切换后标题栏、侧边栏仍会回到内置默认样式。

想彻底避免这一点时，可以在 `settings.json` 里用 `workbench.colorCustomizations` 手动指定 UI 颜色，或改用「只在工作区生效」（`workbench.colorTheme` 写入 `.vscode/settings.json`）。

## 目录结构

```
.
├── package.json                        # 扩展清单，contributes.themes 注册两套主题
├── themes/
│   ├── idea-dark-color-theme.json      # Darcula 风格 tokenColors
│   └── idea-light-color-theme.json     # IntelliJ Light 风格 tokenColors
├── LICENSE
└── README.md
```

## Roadmap

- [ ] 补齐 Kotlin / Swift / PHP 的专属 scope
- [ ] 语义高亮（semantic token）细化：参数、局部变量、类型参数
- [ ] 提供 trae 内置主题对齐的 `colors` 可选补丁文件
- [ ] 截图对照表（IDEA vs Trae）

## License

[MIT](./LICENSE)
