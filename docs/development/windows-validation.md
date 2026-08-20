# Windows 验证与清理手册

## 适用范围

本手册让 Windows 验证可重复、可审计，并能在结束后移除本项目引入的内容。

当前仓库已具备平台无关的 Node Agent Core 和单元测试，**尚未包含可编译的 VSTO Host 项目**。本周末可完成环境就绪、Node UT 和 Ollama 本地性验证；Ribbon、COM、真实 PivotTable 和 Add-in 安装卸载验证，要在 Windows Host 加入仓库后执行。

权威目标环境为 Intel/AMD Windows 10/11 x64 与桌面版 Excel。Apple Silicon Mac 上的 Windows 11 ARM 虚拟机可用于探索性冒烟，不作为 VSTO/COM、Office 位数或安装包的验收依据。

## 清洁验证原则

1. 优先使用独立 Windows x64 虚拟机，在安装前创建 `before-local-excel-ai` 快照。恢复快照是完整还原工具链、注册表和运行时的唯一方式。
2. 若使用物理机，使用独立本地 Windows 测试账户，并将代码、模型、测试工作簿和日志放在一个专用目录。
3. 只使用匿名测试工作簿及其副本；不得在客户工作簿、个人 OneDrive 或生产共享盘中调试。
4. 不为本项目修改 Excel 宏安全策略、可信位置、全局加载项或公司代理。未来若必须设置信任项，安装与卸载必须是可逆的。
5. 清理时只删除本手册创建且人工核对过的项目专用路径与 Add-in 键。不得用通配符删除 Office 文件或注册表父节点。

## 阶段 A：建立隔离环境

### 1. 目标环境与目录

环境优先级：独立 Windows 11 x64 VM（带快照）> 专用 Intel/AMD Windows 物理机或远程开发机 > Windows 11 ARM VM（只做启动探索）。

创建项目专用根目录：

```powershell
New-Item -ItemType Directory -Path 'C:\LocalExcelAi-Test' -Force
New-Item -ItemType Directory -Path 'C:\LocalExcelAi-Test\models' -Force
New-Item -ItemType Directory -Path 'C:\LocalExcelAi-Test\workbooks' -Force
New-Item -ItemType Directory -Path 'C:\LocalExcelAi-Test\logs' -Force
```

记录 Windows 版本、体系结构、Excel 产品版本和位数。Excel 信息位于“文件 → 帐户 → 关于 Excel”；将截图或文本保存至 `C:\LocalExcelAi-Test\logs`。

### 2. 最小工具链

按[开发准备](setup.md)安装 Node.js、Git、Visual Studio、.NET Framework 4.8 Developer Pack、桌面版 Excel 和 VSTO Runtime。Visual Studio 只选：

- `.NET desktop development`
- `Office/SharePoint development`

Office Developer Tools 必须存在，`Excel VSTO Add-in` 模板才会出现。VSTO 使用 .NET Framework，而非现代 .NET；不要用 .NET 8/9/10 SDK 代替 .NET Framework 4.8 Developer Pack。参见 [Microsoft 的 VSTO 开发机配置说明](https://learn.microsoft.com/en-us/visualstudio/vsto/how-to-configure-a-computer-to-develop-office-solutions?view=visualstudio) 和 [VSTO Runtime 支持说明](https://learn.microsoft.com/en-us/visualstudio/vsto/visual-studio-tools-for-office-runtime?view=visualstudio)。

```powershell
node --version
npm --version
git --version
```

在 Visual Studio 的“创建新项目”中搜索 `Excel VSTO Add-in`。模板缺失时，使用 Visual Studio Installer 的“修改”补选 Office/SharePoint development；不要手动复制 VSTO targets 或注册表项。

### 3. 隔离 Ollama 模型

从 [Ollama Windows 官方安装页](https://docs.ollama.com/windows)安装 Ollama。首次下载模型前，指定用户级、项目专用模型目录：

```powershell
[Environment]::SetEnvironmentVariable('OLLAMA_MODELS', 'C:\LocalExcelAi-Test\models', 'User')
```

关闭当前 PowerShell 并打开新窗口，再执行：

```powershell
ollama --version
ollama list
ollama pull <测试模型>
ollama list
```

只下载需评测的模型，并记录准确模型名和标签。不要设置 `OLLAMA_HOST` 使服务监听局域网或公网；第一阶段仅允许 `localhost`。Ollama 安装器可在“添加或删除程序”中卸载，但自定义 `OLLAMA_MODELS` 路径不会随安装器删除，因此放入项目根目录便于清理。[Ollama Windows 安装与卸载说明](https://docs.ollama.com/windows)

## 阶段 B：本周末可完成的验证

### 4. 克隆仓库与运行 UT

将 `<repository-url>` 替换为新建的 GitHub 仓库地址：

```powershell
Set-Location 'C:\LocalExcelAi-Test'
git clone <repository-url> source
Set-Location '.\source'
npm test
```

当前预期是 **18 个测试全部通过**。这验证 Ollama 请求和 JSON 解析（使用假网络适配器）、透视计划的字段/范围/冲突/保护校验、原子操作编译顺序，以及失败后的逆序回滚。它不启动 Excel，也不代表 VSTO 已编译或加载。

### 5. Ollama 本地性检查

```powershell
ollama list
[Environment]::GetEnvironmentVariable('OLLAMA_HOST', 'User')
```

若第二条命令为非空且不是你明确配置的测试值，先记录原值并恢复原值；不要删除其他项目的环境变量。

## 阶段 C：Windows Host 加入后的验证

本阶段目前**待实现**。开始前填入实际值；不得猜测 Add-in ID 后删除注册表。

| 项目 | 实际值（验证时填写） |
| --- | --- |
| Add-in ID |  |
| 安装方式（开发调试 / MSI / ClickOnce） |  |
| 安装目录（必须在项目根目录下） |  |
| 日志目录 |  |
| Excel 位数 |  |

### 6. 编译、加载与回滚冒烟测试

1. 在 Visual Studio 打开 VSTO 方案，目标设为 .NET Framework 4.8，默认使用 `Any CPU`，并记录实际 Excel 位数。
2. 使用匿名 `.xlsx` 夹具的**副本**启动调试，原始夹具保持只读。
3. 在 Excel 的“文件 → 选项 → 加载项 → 管理：COM 加载项”确认 Add-in 已加载，记录 Ribbon 或任务面板状态。
4. 先验证只读工作簿摘要、计划预览和取消；这些步骤不得写入工作簿。
5. 只在用户确认过的测试副本上执行小范围 `build_pivot_analysis`。
6. 验证新 Sheet、PivotTable 名称、字段、聚合、刷新结果，以及源数据未被改变。
7. 制造一个预期失败（如受保护目标 Sheet），确认后续写入停止，且已完成操作按逆序回滚。
8. 重启 Excel，确认没有后台 Excel 进程、重复 Add-in 或残留调试状态。

VSTO Add-in 的发现依赖 Office 下的特定注册表项，开发时 Visual Studio 也会创建它。注册位置和 32/64 位规则见 [Microsoft 的 VSTO Add-in 注册表说明](https://learn.microsoft.com/en-us/visualstudio/vsto/registry-entries-for-vsto-add-ins?view=visualstudio)。

### 7. 验收记录

每次运行在 `C:\LocalExcelAi-Test\logs` 保存 Git SHA、Node/Windows/Excel/VSTO Runtime/Ollama 版本、UT 结果、测试模型名与目录、输入和输出夹具副本哈希、操作计划、批准范围及执行日志。记录成功、拒绝和回滚场景的诊断码，而不只保留异常文本。

## 阶段 D：清理与卸载

### 8. 首选：恢复快照

若使用 VM，关闭 Excel、Visual Studio、终端和 Ollama 后恢复 `before-local-excel-ai` 快照。这会同时还原注册表、环境变量、运行时、模型和缓存，是推荐清理方式。

### 9. 不恢复快照时的清理顺序

每一步不确定时都应停止并保留现场；不要为了“干净”而删除未知内容。

1. **退出进程并保存证据。** 手动关闭 Excel、Visual Studio 和终端；确认不存在未保存工作簿。不要强制结束 `EXCEL.EXE`，除非确认其没有未保存内容。
2. **卸载项目 Add-in。** 若通过 MSI 或 ClickOnce 安装，先用安装器的卸载入口。不要先手动删除 `.vsto`、程序集或注册表项，否则卸载器可能无法完成。
3. **清理开发调试注册。** 仅当已确认实际 Add-in ID，且 `Manifest` 明确位于 `C:\LocalExcelAi-Test` 时，先检查：

   ```powershell
   Get-ItemProperty 'HKCU:\Software\Microsoft\Office\Excel\Addins\<实际 Add-in ID>'
   ```

   确认后才删除**这一条精确键**：

   ```powershell
   Remove-Item -LiteralPath 'HKCU:\Software\Microsoft\Office\Excel\Addins\<实际 Add-in ID>' -Recurse -Force
   ```

   若 Add-in 位于 `HKLM` 或 `WOW6432Node`，不要手动删除；应使用 MSI 卸载或恢复快照。Microsoft 也警告安装器错误删除注册表项会造成系统状态不一致。[VSTO MSI 部署与卸载注意事项](https://learn.microsoft.com/en-us/visualstudio/vsto/deploying-a-vsto-solution-by-using-windows-installer?view=visualstudio)

4. **清理 Ollama 测试资产。** 先用 `ollama list` 列出模型，对每个仅为本项目下载的模型执行 `ollama rm <模型名>`；随后在“设置 → 应用 → 已安装的应用”卸载 Ollama。最后删除项目专用模型目录并撤销变量：

   ```powershell
   Remove-Item -LiteralPath 'C:\LocalExcelAi-Test\models' -Recurse -Force
   [Environment]::SetEnvironmentVariable('OLLAMA_MODELS', $null, 'User')
   ```

   不要删除 `%HOMEPATH%\.ollama`，除非确认没有其他项目模型或配置。

5. **移除测试工作区。** 先在资源管理器核对 `C:\LocalExcelAi-Test` 仅含项目代码、模型、夹具和日志，才执行：

   ```powershell
   Remove-Item -LiteralPath 'C:\LocalExcelAi-Test' -Recurse -Force
   ```

6. **按需移除开发工具。** 若 VM 只用于本项目，可用 Visual Studio Installer 先移除 Office/SharePoint development 或完整卸载 VS。`InstallCleanup.exe` 仅用于常规卸载失败后的恢复，不是日常清理工具，见 [Microsoft 的 Visual Studio 卸载指南](https://learn.microsoft.com/en-us/visualstudio/install/uninstall-visual-studio?view=vs-2022)。Node、Git 和 .NET Framework 若被其他项目使用应保留。
7. **不要手动卸载 VSTO Runtime 或修改 Office。** 它们可能被 Office 或其他加载项共享。若“完全无残留”是硬要求，应使用专用 VM 并恢复快照。

### 10. 清理后的验收

- Excel 的 COM 加载项列表中没有本项目 Add-in。
- `Test-Path 'C:\LocalExcelAi-Test'` 返回 `False`。
- 当前用户的实际 Add-in 注册表键不存在。
- `OLLAMA_MODELS` 用户变量为空，且无仅为本项目下载的模型。
- 常用 Excel 工作簿可正常打开、保存和关闭。

任一检查失败时，不要扩大删除范围。保留日志，记录当前状态，并优先恢复 VM 快照或使用对应安装器的修复/卸载功能。
