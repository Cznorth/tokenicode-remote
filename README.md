# Tokenicode Remote

**电脑跑 Claude Code，手机 / 浏览器当控制台。**

Claude CLI、工作区文件、Git、Provider 配置都在 **PC** 上执行；**Tauri 桌面**、**浏览器 Web**、**Android APK** 通过 HTTP + WebSocket 连接同一套 `tokenicode-server`（默认 `0.0.0.0:8787`）。

```
┌─────────────────┐     HTTP / WS      ┌──────────────────────────────┐
│ 桌面 Tauri      │─── invoke ────────►│ 本机 Claude CLI + 文件系统   │
│ 浏览器 / Android│─── remote API ───►│ tokenicode-server (Rust)     │
└─────────────────┘                    └──────────────────────────────┘
```

| 客户端 | 说明 |
| --- | --- |
| **桌面** | 完整能力：原生文件夹对话框、预览、CLI 安装向导等 |
| **Web** | `pnpm run build:web` 或 `dev --mode web`，连接页填电脑地址 + 令牌 |
| **Android** | Capacitor 壳，用法同 Web；需自行 `pnpm run android:apk:debug` 或从 Releases 取 APK |

数据与配置目录仍为 **`~/.tokenicode`**（与 TOKENICODE 习惯一致）。访问令牌见 `~/.tokenicode/remote_token` 或环境变量 `TOKENICODE_REMOTE_TOKEN`。

---

## 远程服务（电脑端）

在要跑会话的那台电脑上启动 API：

```bash
cd src-tauri
cargo run --bin tokenicode-server
# 或 release: cargo build --release --bin tokenicode-server
```

### 环境变量

| 变量 | 说明 | 默认 |
|------|------|------|
| `TOKENICODE_REMOTE_PORT` | 监听端口 | `8787` |
| `TOKENICODE_REMOTE_HOST` | 绑定地址；仅本机可设为 `127.0.0.1` | `0.0.0.0`（局域网可连） |
| `TOKENICODE_REMOTE_TOKEN` | Bearer 令牌；未设置则生成并写入 `~/.tokenicode/remote_token` | 自动生成 |
| `TOKENICODE_REMOTE_CORS_ORIGINS` | （预留）逗号分隔 Origin 白名单 | 当前实现为 **允许任意 Origin**，鉴权靠令牌 |
| `TOKENICODE_REMOTE_ENABLE=1` | Tauri 桌面启动时**额外**拉起内嵌 HTTP（与独立 `tokenicode-server` **不共享**进程表；手机请用独立二进制） | 关 |

健康检查：

- 本机：`GET http://127.0.0.1:8787/api/health`
- 手机 / 其他设备：`GET http://<电脑局域网IP>:8787/api/health`

Provider 优先从 **CC Switch**（`~/.cc-switch/cc-switch.db`）等本机配置读取，与桌面逻辑一致。

### 远程已支持（摘要）

- 会话：启动 / stdin / 杀进程 / 权限与控制协议（WebSocket 流）
- 文件：目录树、`list-dir`（Windows **此电脑 / 多盘符** 选项目文件夹）
- 元数据：`/api/meta/home`、最近项目列表、加载历史会话 JSONL
- Web / 移动端：`getCapabilities()` 对不可用桌面能力降级

**仍在完善**：部分设置写回、`/api/providers` POST、内嵌服务与桌面共享 `ProcessManager`、移动端布局细节等。

---

## Web 客户端

```bash
pnpm install
pnpm run build:web   # 静态资源在 dist/
pnpm dev --mode web  # 开发，默认 http://localhost:1420
```

浏览器打开后进入 **连接页**，填写：

- 服务地址：`http://192.168.x.x:8787`（与电脑同一局域网）
- 令牌：与 `remote_token` 或 `TOKENICODE_REMOTE_TOKEN` 一致

---

## Android APK（Capacitor）

APK **不内置** Claude；必须先在同一 Wi‑Fi 下运行电脑端 `tokenicode-server`，再在 App 里填地址与令牌。

### 环境

- **Android SDK**（安装 [Android Studio](https://developer.android.com/studio) 即可）
- 构建需 **JDK 21**（可用 Android Studio 自带 JBR；系统若为 Java 17，见下方 `local.properties.example`）

### 首次本机构建

```bash
pnpm install
cp android/local.properties.example android/local.properties
# 编辑 local.properties 中的 sdk.dir 为本机 SDK 路径
pnpm run android:apk:debug
```

产物：`android/app/build/outputs/apk/debug/app-debug.apk`。

| 命令 | 作用 |
|------|------|
| `pnpm run build:android` | `build:web` + `cap sync android` |
| `pnpm run android:open` | 用 Android Studio 打开 `android/` |
| `pnpm run android:apk:debug` | 同步并 `assembleDebug` |

- **发布签名包**：Android Studio → **Build → Generate Signed Bundle / APK**
- **Gradle 拉依赖失败**：可在本机 `android/gradle.properties` 配置 HTTP 代理（勿提交含个人路径的 `local.properties`）；仓库内 `gradle.properties` 含可选 `127.0.0.1:7890` 示例，不需要请注释
- **cleartext HTTP**：Manifest 已允许，便于连局域网 `http://` 服务

---

## 前端 bridge

业务统一从 `src/lib/bridge` 引用 `bridge` 与事件监听；桌面走 Tauri `invoke`，Web / Android 走 `remote-bridge`（fetch + WebSocket）。

---

## 更新记录

### Tokenicode Remote — 远程与 Android（近期）

- **`tokenicode-server` 默认绑定 `0.0.0.0:8787`**，手机 / 平板可通过局域网 IP 连接
- **Capacitor 7 Android 工程**：`pnpm run android:apk:debug` 打调试包；Web 远程模式 `base: './'` 适配 APK 内资源
- **远程文件夹选择器（Windows 服务端）**：「此电脑」列出 C: / D: … 各盘符；输入栏 / 侧栏添加项目走同一选择器
- CORS：**允许任意 Origin**；安全依赖 **Bearer 令牌**（连接页必填）
- Provider / 代理：第三方 `ANTHROPIC_BASE_URL` 时避免误注入本机 Clash 代理导致 502（见服务端日志）

### Tokenicode Remote（v0.10.12）

- 本仓库独立品牌 **Tokenicode Remote**（`com.cznorth.tokenicode-remote`），与上游分叉分开安装
- 配置与会话路径 **`~/.tokenicode`**
- 应用内更新端点暂空，待 [Cznorth/tokenicode-remote Releases](https://github.com/Cznorth/tokenicode-remote/releases) 配置
- 功能基线继承 [mistydew/tokenicode-deepseek-alpha](https://github.com/mistydew/tokenicode-deepseek-alpha)

### v0.10.12-alpha.1

- 修正 DeepSeek OpenAI `base_url`：`https://api.deepseek.com` 不再强行补 `/v1`
- 显式 `/v1` 仍兼容

### v0.10.11-alpha.1

- Skills 翻译 API Base URL / 代理兼容性；`Accept-Encoding: identity` 等

### v0.10.10-alpha.1

- 切换 Provider 后模型选择跟随当前 Provider

### v0.10.9-alpha.1

- 侧栏「添加文件夹」、新任务与添加文件夹统一 draft 逻辑

### v0.10.8-alpha.1

- 设置中可调自动 compact 阈值（K tokens）

### v0.10.7-alpha.1

- 上下文窗口 200K / 声明 1M；1M 时 compact 阈值与 CLI 环境变量联动

### v0.10.6-alpha.1

- 聊天区轮次时间线与「最新」跳转

### v0.10.5-alpha.1

- 输入栏权限模式切换（标准自动 / 全自动 / 询问 / 计划）

### v0.10.4-alpha.1

- 新任务 draft、无 Provider 时模型回退等修复

### v0.10.3-alpha.1

- MCP 设置页扫描与导入

### v0.10.2-alpha.1

- 本地 Ollama 模型页

### v0.10.1-alpha.1

- 更新源与 Windows 发布产物（分叉后更新源已独立，见上文）

> 后续版本继续在本节追加说明。

**Tokenicode Remote** 在 TOKENICODE 桌面 GUI 上增加独立分发标识，并保留 DeepSeek / CC Switch / Skills 等 Alpha 线能力。详见 [LICENSE](LICENSE)、[NOTICE](NOTICE)。

> 基于 [TOKENICODE](https://github.com/yiliqi78/TOKENICODE) 与 [tokenicode-deepseek-alpha](https://github.com/mistydew/tokenicode-deepseek-alpha)。感谢 TinyZ / yiliqi78 及开源社区。

---

## 仓库与远程

| 远程 | 地址 | 说明 |
| --- | --- | --- |
| **origin** | `https://github.com/Cznorth/tokenicode-remote.git` | 本仓库 |
| **upstream** | `https://github.com/mistydew/tokenicode-deepseek-alpha` | Alpha 功能基线 |

---

## 功能亮点

- **远程控制台（本仓库重点）**
  - PC 常驻 `tokenicode-server`，手机浏览器 / Android 连同一 API
  - 多会话流式输出、权限卡片、远程选工作目录（含 Windows 多盘符）
  - 与桌面共用 CC Switch / `~/.tokenicode` Provider 逻辑（读请求在服务端执行）

- **DeepSeek / CC Switch 适配**
  - 界面 `DeepseekV4Pro` / `DeepseekV4Flash` → API `deepseek-v4-pro` / `deepseek-v4-flash`
  - 兼容旧 Claude 显示名归一

- **独立 Provider 配置**
  - Anthropic / OpenAI 兼容、Base URL、模型映射、代理

- **Codex Skills 面板**
  - 扫描、去重、编辑、启用/禁用、翻译预览

- **内置网页预览**（桌面）

- **主题与字体**、**新对话目录记忆**、**桌面工作流**（文件树、回退、导出等）

## 相比原版 TOKENICODE

| 方向 | 原版 TOKENICODE | Tokenicode Remote |
| --- | --- | --- |
| 远程控制 | 无官方手机控制台 | `tokenicode-server` + Web / Android |
| 模型 / Provider | 偏 Claude 原生 | DeepSeek 映射 + CC Switch + 多 Provider |
| Skills | 无完整 Codex 面板 | 扫描、翻译、管理 |
| 安装标识 | 原版包名 | `com.cznorth.tokenicode-remote` |

（其余主题、字体、Preview 等差异见历史更新说明。）

---

## 下载

- **桌面 Windows**： [Releases](https://github.com/Cznorth/tokenicode-remote/releases)（就绪后）或本地 `pnpm tauri build` → `src-tauri/target/release/`
- **Android 调试包**：本地 `pnpm run android:apk:debug`，或 Releases 中的 `app-debug.apk`（若已上传）
- **Web**：自行 `pnpm run build:web` 部署 `dist/`，或 `pnpm dev --mode web` 开发

首次使用请配置 Provider；远程客户端还需电脑端服务与令牌。

---

## 快速开始

### 只用桌面（本机 Claude）

1. 安装并打开 **Tokenicode Remote**（Tauri）。
2. 设置里配置 API Provider。
3. 选择项目文件夹，开始对话。

### 手机 / 平板遥控电脑上的 Claude

1. 在 **电脑** 上：`cargo run --bin tokenicode-server`（记下局域网 IP 与 `remote_token`）。
2. 在 **手机** 安装 APK 或用浏览器打开 Web 构建页。
3. 连接页填写 `http://<电脑IP>:8787` 与令牌。
4. 添加项目文件夹（远程列表可浏览电脑磁盘）、新建任务、发消息。

### DeepSeek / CC Switch 模型建议

| 用途 | 显示名 | API model |
| --- | --- | --- |
| 高质量 | DeepseekV4Pro | `deepseek-v4-pro` |
| 快速 | DeepseekV4Flash | `deepseek-v4-flash` |

官方 OpenAI 兼容：`https://api.deepseek.com`（不必强行加 `/v1`）。

---

## Skills 翻译 API

技能面板齿轮：**Anthropic / OpenAI**、Base URL、API Key、Model（如 `deepseek-v4-flash`）、可选 Proxy URL。

---

## 本地开发

环境：**Node.js**、**pnpm**、**Rust**、Tauri 2（桌面）、Android SDK（APK）。

```bash
pnpm install

# 桌面
pnpm tauri dev
pnpm tauri build

# Web 远程 UI
pnpm dev --mode web
pnpm run build:web

# Android
pnpm run android:apk:debug
```

```bash
# 仅远程 API（无窗口）
cd src-tauri && cargo run --bin tokenicode-server
```

Windows MSVC 打包示例见历史文档；无签名私钥时安装包签名可能失败，但 `tokenicode.exe` 仍会生成。

---

## 与原 TOKENICODE 的关系

个人分叉：**Tokenicode Remote** = 独立品牌 + **局域网远程会话** + Alpha 线 DeepSeek / Skills。上游：

- [TOKENICODE](https://github.com/yiliqi78/TOKENICODE)
- [tokenicode-deepseek-alpha](https://github.com/mistydew/tokenicode-deepseek-alpha)

---

## 许可证

**Apache License 2.0** — [LICENSE](LICENSE)、[NOTICE](NOTICE)

## 致谢

- [TOKENICODE](https://github.com/yiliqi78/TOKENICODE) / [tokenicode-deepseek-alpha](https://github.com/mistydew/tokenicode-deepseek-alpha)
- [Tauri](https://tauri.app)、[React](https://react.dev)、[Capacitor](https://capacitorjs.com)
- Claude Code / Codex skills 生态