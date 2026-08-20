# Windows Validation and Cleanup Guide

## Scope

This guide makes Windows validation repeatable and auditable, with a cleanup path that removes only content introduced by this project.

The repository currently contains the platform-independent Node Agent Core and unit tests; it **does not yet contain a compilable VSTO Host project**. This weekend, validate environment readiness, Node unit tests, and Ollama locality. Validate the Ribbon, COM, real PivotTables, and add-in installation/uninstallation after the Windows Host enters the repository.

The authoritative target is Intel/AMD Windows 10/11 x64 with desktop Excel. A Windows 11 ARM VM on an Apple Silicon Mac is useful for exploratory smoke testing, but is not an acceptance environment for VSTO/COM, Office bitness, or installer behavior.

## Principles for a clean validation environment

1. Prefer a dedicated Windows x64 VM and take a `before-local-excel-ai` snapshot before installing anything. Snapshot restoration is the only complete way to revert tooling, registry state, and runtimes.
2. If a physical machine is necessary, use a separate local Windows test account and keep project code, models, test workbooks, and logs in one dedicated directory.
3. Use only anonymized test workbooks and copies. Never debug against customer workbooks, personal OneDrive folders, or production shares.
4. Do not change Excel macro security, trusted locations, global add-ins, or corporate proxy settings for this project. Any future trust setting must have a reversible install and uninstall path.
5. During cleanup, delete only project-specific paths and add-in keys created and manually inspected through this guide. Never use wildcards to delete Office paths or registry parents.

## Stage A: create an isolated environment

### 1. Target environment and directories

Environment order: dedicated Windows 11 x64 VM with snapshots > dedicated Intel/AMD Windows workstation or remote development machine > Windows 11 ARM VM for exploratory startup only.

Create a project root:

```powershell
New-Item -ItemType Directory -Path 'C:\LocalExcelAi-Test' -Force
New-Item -ItemType Directory -Path 'C:\LocalExcelAi-Test\models' -Force
New-Item -ItemType Directory -Path 'C:\LocalExcelAi-Test\workbooks' -Force
New-Item -ItemType Directory -Path 'C:\LocalExcelAi-Test\logs' -Force
```

Record the Windows version and architecture plus the Excel product version and bitness. Find Excel information under **File > Account > About Excel**, and save a screenshot or text file under `C:\LocalExcelAi-Test\logs`.

### 2. Minimum toolchain

Install Node.js, Git, Visual Studio, the .NET Framework 4.8 Developer Pack, desktop Excel, and the VSTO Runtime as described in the [development setup](setup_en.md). In Visual Studio, select only:

- `.NET desktop development`
- `Office/SharePoint development`

Office Developer Tools must be present for the `Excel VSTO Add-in` template to appear. VSTO uses .NET Framework rather than modern .NET; do not substitute a .NET 8/9/10 SDK for the .NET Framework 4.8 Developer Pack. See Microsoft's [Office-solution computer setup guide](https://learn.microsoft.com/en-us/visualstudio/vsto/how-to-configure-a-computer-to-develop-office-solutions?view=visualstudio) and [VSTO Runtime support statement](https://learn.microsoft.com/en-us/visualstudio/vsto/visual-studio-tools-for-office-runtime?view=visualstudio).

```powershell
node --version
npm --version
git --version
```

In Visual Studio, search **Create a new project** for `Excel VSTO Add-in`. If it is missing, use **Modify** in Visual Studio Installer to add Office/SharePoint development. Do not copy VSTO targets or registry entries manually.

### 3. Isolate Ollama models

Install Ollama from the [official Windows guide](https://docs.ollama.com/windows). Before downloading any model, assign a user-scoped model directory inside the project root:

```powershell
[Environment]::SetEnvironmentVariable('OLLAMA_MODELS', 'C:\LocalExcelAi-Test\models', 'User')
```

Close PowerShell and open a new window, then run:

```powershell
ollama --version
ollama list
ollama pull <test-model>
ollama list
```

Download only models under evaluation and record their exact name and tag. Do not set `OLLAMA_HOST` to listen on a LAN or public interface; stage one allows localhost only. The Ollama installer can be removed through **Add or remove programs**, but a custom `OLLAMA_MODELS` path is not removed by the installer. Keeping it under the project root makes cleanup explicit. [Ollama Windows installation and uninstall notes](https://docs.ollama.com/windows)

## Stage B: validation that can be completed this weekend

### 4. Clone the repository and run unit tests

Replace `<repository-url>` with the GitHub repository URL that you create:

```powershell
Set-Location 'C:\LocalExcelAi-Test'
git clone <repository-url> source
Set-Location '.\source'
npm test
```

The current expected result is **18 passing tests**. This verifies Ollama request construction and JSON parsing with a fake network adapter, field/scope/conflict/protected-output validation for pivot plans, atomic-operation compilation order, and reverse rollback after failure. It does not start Excel and is not evidence that VSTO has compiled or loaded.

### 5. Check Ollama locality

```powershell
ollama list
[Environment]::GetEnvironmentVariable('OLLAMA_HOST', 'User')
```

If the second command is nonempty and is not an intentional test value, record and restore its original value. Do not delete another project's environment variable.

## Stage C: validation after the Windows Host is added

This stage is **not implemented yet**. Fill in actual values before starting; never infer an Add-in ID and then delete registry entries.

| Item | Actual value (fill during validation) |
| --- | --- |
| Add-in ID |  |
| Installation method (debug / MSI / ClickOnce) |  |
| Installation directory (must be below the project root) |  |
| Log directory |  |
| Excel bitness |  |

### 6. Build, load, and rollback smoke test

1. Open the VSTO solution in Visual Studio, target .NET Framework 4.8, use `Any CPU` by default, and record actual Excel bitness.
2. Start debugging with a **copy** of an anonymized `.xlsx` fixture; keep the original fixture read-only.
3. In Excel, open **File > Options > Add-ins > Manage: COM Add-ins**. Confirm that the add-in is loaded and record Ribbon or task-pane state.
4. Test a read-only workbook summary, then plan preview and cancellation. None may write to the workbook.
5. Run a small-scope `build_pivot_analysis` only against the approved test copy.
6. Verify the new sheet, PivotTable name, fields, aggregations, refresh result, and unchanged source data.
7. Produce an expected failure, such as a protected destination sheet. Confirm that subsequent writes stop and completed operations roll back in reverse order.
8. Restart Excel and confirm there is no background Excel process, duplicate add-in, or persisted debug state.

Office discovers VSTO add-ins through specific Office registry entries, including entries that Visual Studio creates during development. See Microsoft's [VSTO add-in registry reference](https://learn.microsoft.com/en-us/visualstudio/vsto/registry-entries-for-vsto-add-ins?view=visualstudio) for location and 32/64-bit rules.

### 7. Acceptance record

For every run, save under `C:\LocalExcelAi-Test\logs`: Git SHA; Node, Windows, Excel, VSTO Runtime, and Ollama versions; unit-test result; model name and location; input/output fixture-copy hashes; operation plan; approved scope; and execution log. Record diagnostic codes for success, rejection, and rollback scenarios rather than only exception text.

## Stage D: cleanup and uninstall

### 8. Preferred option: restore the snapshot

For a VM, close Excel, Visual Studio, terminals, and Ollama, then restore the `before-local-excel-ai` snapshot. This reverts registry values, environment variables, runtimes, models, and caches together and is the recommended cleanup path.

### 9. Cleanup order when no snapshot is restored

Stop and preserve the environment when any step is uncertain. Never delete unknown content merely to make a machine look clean.

1. **Exit processes and retain evidence.** Close Excel, Visual Studio, and terminals manually after confirming there are no unsaved workbooks. Do not force-kill `EXCEL.EXE` unless you have confirmed that it has no unsaved content.
2. **Uninstall the project add-in.** If installed through MSI or ClickOnce, use the installer's uninstall entry first. Do not first delete `.vsto`, assemblies, or registry values, because the uninstaller may then be unable to finish.
3. **Remove debug registration.** Only after confirming the real Add-in ID and that the `Manifest` points inside `C:\LocalExcelAi-Test`, inspect the current-user entry:

   ```powershell
   Get-ItemProperty 'HKCU:\Software\Microsoft\Office\Excel\Addins\<actual Add-in ID>'
   ```

   After verification, remove **only that exact key**:

   ```powershell
   Remove-Item -LiteralPath 'HKCU:\Software\Microsoft\Office\Excel\Addins\<actual Add-in ID>' -Recurse -Force
   ```

   If an add-in resides under `HKLM` or `WOW6432Node`, do not delete it manually. Use the MSI uninstaller or restore the snapshot. Microsoft warns that incorrect installer registry deletion can leave a machine inconsistent. [VSTO MSI deployment and uninstall caution](https://learn.microsoft.com/en-us/visualstudio/vsto/deploying-a-vsto-solution-by-using-windows-installer?view=visualstudio)

4. **Remove Ollama test assets.** Use `ollama list`, then run `ollama rm <model>` for each model downloaded only for this project. Uninstall Ollama through **Settings > Apps > Installed apps**, then remove the project model directory and variable:

   ```powershell
   Remove-Item -LiteralPath 'C:\LocalExcelAi-Test\models' -Recurse -Force
   [Environment]::SetEnvironmentVariable('OLLAMA_MODELS', $null, 'User')
   ```

   Do not delete `%HOMEPATH%\.ollama` unless you have confirmed it contains no models or configuration for another project.

5. **Remove the test workspace.** Inspect `C:\LocalExcelAi-Test` in Explorer to confirm that it contains only project code, models, fixtures, and logs, then run:

   ```powershell
   Remove-Item -LiteralPath 'C:\LocalExcelAi-Test' -Recurse -Force
   ```

6. **Remove development tooling only when appropriate.** On a VM dedicated to this project, use Visual Studio Installer to remove Office/SharePoint development or uninstall Visual Studio. `InstallCleanup.exe` is a recovery tool for a failed normal uninstall, not normal cleanup; see Microsoft's [Visual Studio uninstall guide](https://learn.microsoft.com/en-us/visualstudio/install/uninstall-visual-studio?view=vs-2022). Keep Node, Git, and .NET Framework when other work uses them.
7. **Do not manually uninstall VSTO Runtime or modify Office.** They may be shared with Office or another add-in. If zero residue is a hard requirement, use a dedicated VM and restore its snapshot.

### 10. Cleanup acceptance

- Excel's COM Add-ins list does not contain this project's add-in.
- `Test-Path 'C:\LocalExcelAi-Test'` returns `False`.
- The actual current-user add-in registry key no longer exists.
- The user-level `OLLAMA_MODELS` variable is empty, and no model downloaded only for this project remains.
- Ordinary Excel workbooks open, save, and close normally.

If any check fails, do not broaden deletion. Keep the logs, record current state, and prefer restoring the VM snapshot or the relevant installer's repair/uninstall path.
