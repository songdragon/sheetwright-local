# Development Setup

## Purpose and platform split

This project has two different kinds of development work. They must not be conflated.

| Work | macOS | Windows |
| --- | --- | --- |
| Agent Core, plan protocol, skill compilation, unit tests, and documentation | Supported | Supported |
| Local-model integration through Ollama | Supported | Supported |
| VSTO/COM compilation | Not supported | Supported |
| Native Excel objects, PivotTables, and rollback verification | Not supported | Supported |

The stage-one Excel Host is a Windows VSTO/COM add-in. macOS should not attempt to build VSTO by installing the .NET SDK: VSTO depends on Windows, desktop Excel, and .NET Framework, and modern .NET cannot create VSTO Add-ins. The platform-independent Agent Core communicates with the future Windows Host through a local JSON protocol, so it can be developed and tested on macOS first.

## macOS development dependencies

### Required

1. **Node.js 22 LTS or later**

   The current Agent Core uses native ESM and Node's built-in test runner, with no third-party npm dependencies. Install an LTS version from the [official Node.js download page](https://nodejs.org/en/download), or use the team's standard version manager.

   Verify after installation:

   ```zsh
   node --version
   npm --version
   ```

2. **Git**

   Git is used for version control and for synchronizing with the future Windows environment. Git on macOS can be provided by Xcode Command Line Tools, Homebrew, or the Git installer.

   ```zsh
   git --version
   ```

3. **Code editor**

   VS Code or any editor with JavaScript, JSON, and Markdown support is recommended. The current core is not tied to one IDE.

### Recommended for local-model integration

4. **Ollama for macOS**

   This is used for later connection testing and model evaluation. Ollama currently requires macOS 14 Sonoma or later; use the installer from the [official Ollama macOS download page](https://ollama.com/download/mac).

   Verify installation and download one baseline model:

   ```zsh
   ollama --version
   ollama pull qwen3.5:4b
   ollama list
   ```

   `qwen3.5:4b` is a candidate baseline for protocol and skill evaluation, not the only or final default model. Model files use several GB of disk space, so verify free space first.

### Not needed on macOS

- Visual Studio for Windows is not required.
- .NET Framework 4.8 and the VSTO Runtime are Windows-only requirements.
- Do not validate VSTO, COM, Ribbon behavior, real PivotTables, or Excel rollback on macOS.

### macOS validation command

After cloning or synchronizing the repository, run from the repository root:

```zsh
npm test
```

This validates only platform-independent Agent Core unit tests. It does not mean that the Windows Excel Host has been built or verified.

## Windows development and verification dependencies

Windows is the stage-one development, integration, and release-verification environment for the Excel Host. Use a clean Windows 10/11 x64 virtual machine or physical computer where possible. Do not use real client workbooks for development testing.

See the [Windows validation and cleanup guide](windows-validation_en.md) for the full isolation, validation, uninstall, and cleanup procedure.

### Required software

1. **Windows 10 or later, x64**

2. **Desktop Microsoft Excel**

   The first validation target is 64-bit desktop Excel from Microsoft 365. Record the exact Excel version and bitness. VSTO/COM deployment bitness must match Office bitness.

3. **Visual Studio 2022 (Community, Professional, or Enterprise)**

   In the Visual Studio Installer, select at least:

   - `.NET desktop development`
   - `Office/SharePoint development`

   Confirm that VSTO/Office Build Tools are installed. You should be able to find an Excel VSTO Add-in template under `Office/SharePoint` when creating a project.

4. **.NET Framework 4.8 development environment**

   The VSTO Runtime uses .NET Framework 4.8 as its last major version. VSTO Add-ins cannot be created with modern .NET (.NET 5+ or .NET Core). The future Windows Host targets .NET Framework 4.8. If the target framework is unavailable in Visual Studio, install the matching .NET Framework 4.8 Developer Pack.

5. **Visual Studio Tools for Office Runtime (VSTO Runtime)**

   Visual Studio and Office often install it, but both the development machine and final verification machine must confirm its availability. It is one of the prerequisites for running a VSTO Add-in.

6. **Node.js 22 LTS or later**

   Used to run the same Agent Core and unit tests as macOS.

   ```powershell
   node --version
   npm --version
   ```

7. **Ollama for Windows**

   Install it from the [official Ollama Windows download page](https://ollama.com/download/windows). Ollama currently requires Windows 10 or later.

   ```powershell
   ollama --version
   ollama pull qwen3.5:4b
   ollama list
   ```

8. **Git for Windows**

   Used to synchronize the repository and submit changes.

### Recommended hardware

- 16 GB of memory is the baseline for a local 4B model, Excel, and an IDE running together. Use 8 GB only for degraded-mode testing.
- An SSD and at least 20 GB of free storage for Visual Studio, models, test workbooks, and build output.
- Prefer 64-bit Office. If 32-bit Office must be supported, treat it as a separate compatibility matrix and installer target.

### Windows setup sequence

1. Install desktop Excel from Microsoft 365 and record its version and bitness.
2. Install Visual Studio 2022 with `.NET desktop development` and `Office/SharePoint development`.
3. Confirm that an `Excel VSTO Add-in` project can be created. If the template is missing, modify the installation to add Office/SharePoint and VSTO components.
4. Confirm that the project targets .NET Framework 4.8, not modern .NET.
5. Install or verify the VSTO Runtime.
6. Install Node.js, Git, and Ollama.
7. Pull this repository and first run the platform-independent tests:

   ```powershell
   npm test
   ```

8. Once the VSTO Host project exists, start debugging from Visual Studio with the same bitness as Excel. Use anonymized test workbooks on the first run.

### Windows verification checklist

- `node --version` and `npm --version` work.
- `ollama --version` and `ollama list` work, and a local model can be read.
- Visual Studio can create and build an Excel VSTO Add-in.
- Excel loads the debug add-in and shows its Ribbon/task pane.
- Communication between the add-in and Agent Core on `localhost` makes no external network requests.
- Real Excel integration tests write only to isolated test copies and never modify original fixture workbooks.
- Excel bitness, VSTO Host bitness, and installer bitness match.

## Runtime and release prerequisites

The future Windows installer must detect and handle:

- Installed Microsoft Office/Excel and its bitness.
- .NET Framework 4.8.
- VSTO Runtime.
- Add-in signing, trust, and registry entries.
- Whether Ollama is running, whether an approved model exists, and whether its endpoint is restricted to `localhost` or an approved intranet address.
- Whether the user has permission to install or update the add-in.

VSTO deployment also registers the add-in. Microsoft documents that 64-bit Office reads add-ins from the 64-bit registry hive, and that matching 32-bit and 64-bit installer packages are required when supporting both Office bitnesses.

## What can run now and what needs Windows

| Item | Current status | Environment |
| --- | --- | --- |
| Agent Core unit tests | Can run now with Node | macOS / Windows |
| Ollama connection and structured-plan integration | To implement; can run locally | macOS / Windows |
| VSTO/COM Host | To implement | Windows + Excel + Visual Studio |
| Real Excel PivotTable, chart, and page-layout tests | To implement | Windows + Excel |
| Installer, signing, and bitness compatibility tests | To implement | Windows |

## Official references

- [VSTO and modern .NET boundaries](https://learn.microsoft.com/en-us/visualstudio/vsto/visual-studio-tools-for-office-runtime?view=visualstudio)
- [Create VSTO Office projects](https://learn.microsoft.com/en-us/visualstudio/vsto/how-to-create-office-projects-in-visual-studio?view=visualstudio)
- [VSTO deployment prerequisites and 32/64-bit considerations](https://learn.microsoft.com/en-us/visualstudio/vsto/deploying-a-vsto-solution-by-using-windows-installer?view=visualstudio)
- [Visual Studio installation and workloads](https://learn.microsoft.com/en-us/visualstudio/install/install-visual-studio?view=visualstudio)
- [Ollama for macOS](https://ollama.com/download/mac)
- [Ollama for Windows](https://ollama.com/download/windows)
