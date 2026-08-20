# 开发准备

## 目的和平台分工

本项目有两类开发工作，不能混为一谈：

| 工作 | macOS | Windows |
| --- | --- | --- |
| Agent Core、计划协议、技能编译、UT、文档 | 支持 | 支持 |
| Ollama 本地模型联调 | 支持 | 支持 |
| VSTO/COM 编译 | 不支持 | 支持 |
| 真实 Excel 原生对象、透视表和回滚验证 | 不支持 | 支持 |

第一阶段的 Excel Host 是 Windows VSTO/COM 插件。macOS 不应尝试安装 .NET SDK 来构建 VSTO：VSTO 依赖 Windows、Excel 桌面版和 .NET Framework；现代 .NET 不能用于创建 VSTO Add-in。平台无关的 Agent Core 通过本地 JSON 协议与将来的 Windows Host 对接，因此可先在 macOS 上开发和测试。

## macOS 开发依赖

### 必需

1. **Node.js 22 LTS 或更高版本**

   当前 Agent Core 使用原生 ESM 和 Node 内置测试运行器，没有 npm 第三方依赖。推荐从 [Node.js 官方下载页](https://nodejs.org/en/download) 安装 LTS 版本；也可以使用团队统一的版本管理工具。

   安装后验证：

   ```zsh
   node --version
   npm --version
   ```

2. **Git**

   用于版本控制和后续 Windows 环境同步。macOS 可以通过 Xcode Command Line Tools、Homebrew 或 Git 官方安装包提供 Git。

   ```zsh
   git --version
   ```

3. **代码编辑器**

   推荐 VS Code 或任何支持 JavaScript、JSON 和 Markdown 的编辑器。当前核心没有 IDE 锁定。

### 本地模型联调：建议安装

4. **Ollama for macOS**

   用于后续连接测试和模型行为评测。官方当前要求 macOS 14 Sonoma 或更新系统；优先使用 [Ollama macOS 官方下载页](https://ollama.com/download/mac) 的安装器。

   安装后验证并下载一个基线模型：

   ```zsh
   ollama --version
   ollama pull qwen3.5:4b
   ollama list
   ```

   `qwen3.5:4b` 是当前协议/技能评测的候选基线，不代表唯一或最终默认模型。模型文件占用数 GB 磁盘空间，安装前应确认可用空间。

### macOS 不需要安装的内容

- 不需要安装 Visual Studio for Windows。
- 不需要安装 .NET Framework 4.8 或 VSTO Runtime；两者都是 Windows 侧需求。
- 不需要在 macOS 上验证 VSTO、COM、Ribbon、真实 PivotTable 或 Excel 回滚行为。

### macOS 验证命令

克隆或同步本仓库后，在根目录运行：

```zsh
npm test
```

这只验证平台无关的 Agent Core 单元测试。它不代表 Windows Excel Host 已被编译或验证。

## Windows 开发和验证依赖

Windows 是第一阶段 Excel Host 的开发、集成和发布验证环境。建议使用干净的 Windows 10/11 x64 虚拟机或物理机，并且不要将真实客户工作簿用于开发测试。

完整的隔离、验证、卸载与清理步骤见 [Windows 验证与清理手册](windows-validation.md)。

### 必需软件

1. **Windows 10 或更新版本，x64**

2. **桌面版 Microsoft Excel**

   第一阶段以 64 位 Microsoft 365 桌面版 Excel 为主要验证目标。记录实际 Excel 版本和位数；VSTO/COM 的部署位数必须与 Office 位数匹配。

3. **Visual Studio 2022（Community、Professional 或 Enterprise）**

   在 Visual Studio Installer 中至少选择：

   - `.NET desktop development`
   - `Office/SharePoint development`

   并确认已安装 VSTO/Office Build Tools。创建项目时应能在 `Office/SharePoint` 下找到 Excel VSTO Add-in 模板。

4. **.NET Framework 4.8 开发环境**

   VSTO Runtime 以 .NET Framework 4.8 作为最后一个主要版本；VSTO Add-in 不支持用现代 .NET（.NET 5+ / .NET Core）创建。将来 Windows Host 项目目标设为 .NET Framework 4.8；若 Visual Studio 中无法选择该目标框架，安装相应的 .NET Framework 4.8 Developer Pack。

5. **Visual Studio Tools for Office Runtime（VSTO Runtime）**

   Visual Studio 和 Office 往往会安装它，但开发机和最终验证机都必须确认运行时可用。它是运行 VSTO Add-in 的必要前提之一。

6. **Node.js 22 LTS 或更高版本**

   用于运行与 macOS 相同的 Agent Core 和 UT。安装后执行：

   ```powershell
   node --version
   npm --version
   ```

7. **Ollama for Windows**

   从 [Ollama Windows 官方下载页](https://ollama.com/download/windows) 安装。官方当前要求 Windows 10 或更新版本。

   ```powershell
   ollama --version
   ollama pull qwen3.5:4b
   ollama list
   ```

8. **Git for Windows**

   用于同步仓库和提交修改。

### 建议硬件

- 16 GB 内存作为本地 4B 模型、Excel 和 IDE 同时运行的基线；8 GB 只用于降级测试。
- SSD 和至少 20 GB 可用空间，用于 Visual Studio、模型、测试工作簿和构建产物。
- 推荐 64 位 Office。若必须支持 32 位 Office，应把它作为单独的兼容性矩阵和安装包目标。

### Windows 配置步骤

1. 安装 Microsoft 365 桌面版 Excel，并记下版本与位数。
2. 安装 Visual Studio 2022，勾选 `.NET desktop development` 与 `Office/SharePoint development`。
3. 确认可以新建 `Excel VSTO Add-in` 项目；若模板缺失，返回 Installer 补全 Office/SharePoint 和 VSTO 组件。
4. 确认项目目标是 .NET Framework 4.8，而非现代 .NET。
5. 安装或确认 VSTO Runtime。
6. 安装 Node.js、Git 和 Ollama。
7. 拉取本仓库，先运行平台无关测试：

   ```powershell
   npm test
   ```

8. 等 VSTO Host 项目加入后，在 Visual Studio 中以与 Excel 相同的位数启动调试；首次调试使用匿名测试工作簿。

### Windows 验证清单

- `node --version` 和 `npm --version` 正常。
- `ollama --version`、`ollama list` 正常，且本地模型可被读取。
- Visual Studio 能创建和编译 Excel VSTO Add-in。
- Excel 启动后能加载调试 Add-in，且 Ribbon/任务面板可见。
- Add-in 与 `localhost` 上的 Agent Core 通信时不访问外部网络。
- 真实 Excel 集成测试只写入隔离的测试副本，不修改原始夹具工作簿。
- Excel 64 位/32 位、VSTO Host 和安装包位数一致。

## 运行时与发布前提

未来交付给 Windows 用户的安装包需检查并处理：

- Microsoft Office/Excel 是否已安装及其位数。
- .NET Framework 4.8。
- VSTO Runtime。
- Add-in 签名、信任与注册表项。
- Ollama 是否已运行、是否存在已批准模型、模型地址是否仅限 `localhost` 或已批准内网地址。
- 用户是否具备安装/更新插件的权限。

VSTO 方案部署时还需要注册 Add-in；Microsoft 文档特别指出，64 位 Office 从 64 位注册表查找 Add-in，若同时支持 32/64 位 Office，需要分别制作匹配的安装包。

## 当前可执行与待 Windows 环境完成的内容

| 项目 | 当前状态 | 执行环境 |
| --- | --- | --- |
| Agent Core UT | 当前可在 Node 环境运行 | macOS / Windows |
| Ollama 连接与结构化计划联调 | 待实现并可在本机进行 | macOS / Windows |
| VSTO/COM Host | 待实现 | Windows + Excel + Visual Studio |
| 真实 Excel 透视表、图表、页面布局测试 | 待实现 | Windows + Excel |
| 安装包、签名和位数兼容测试 | 待实现 | Windows |

## 官方依据

- [VSTO 与现代 .NET 的边界](https://learn.microsoft.com/en-us/visualstudio/vsto/visual-studio-tools-for-office-runtime?view=visualstudio)
- [创建 VSTO Office 项目](https://learn.microsoft.com/en-us/visualstudio/vsto/how-to-create-office-projects-in-visual-studio?view=visualstudio)
- [VSTO 部署先决条件与 32/64 位注意事项](https://learn.microsoft.com/en-us/visualstudio/vsto/deploying-a-vsto-solution-by-using-windows-installer?view=visualstudio)
- [Visual Studio 安装与工作负载](https://learn.microsoft.com/en-us/visualstudio/install/install-visual-studio?view=visualstudio)
- [Ollama for macOS](https://ollama.com/download/mac)
- [Ollama for Windows](https://ollama.com/download/windows)
