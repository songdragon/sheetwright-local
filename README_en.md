# Local Excel AI Agent

An Excel operation agent for independent consultants and local-first office workflows.

It connects to local models through runtimes such as Ollama. The product is not intended to be a chat sidebar, an AI formula function, or an advisory assistant. After user approval, it should reliably create and modify deliverable Excel workbooks, including data tables, formulas, formatting, PivotTables, charts, and print settings.

> Current status: the platform-independent Stage 0 Agent Core prototype is complete (plan validation, pivot-analysis compilation, transactional rollback, structured Ollama planning, and unit tests). The Windows VSTO/COM Host still needs implementation and validation in a Windows development environment.

## Core principles

- **Deliver outcomes, not suggestions**: the user describes the desired result and the agent completes the workbook.
- **Local first**: workbook content and model inference stay on the user's machine or controlled intranet by default.
- **Native to each platform**: choose the right Excel integration and user experience for each platform instead of optimizing for a shared UI.
- **The model understands; the software guarantees correctness**: the model produces a constrained plan, while deterministic code performs calculation, execution, verification, and rollback.
- **Approve before execution**: broad changes must disclose their impact and require user approval.
- **Repeatable quality**: fixed workbooks, scenarios, and model matrices must be run repeatedly instead of relying on successful demos.

## Stage one

Stage one targets desktop Excel on Windows:

- Use C# VSTO/COM for deep access to Excel's native object model.
- Connect to local Ollama models, with roughly 4B-parameter models as the primary target.
- Start with a small number of complete workflows: build a clean data table, create a pivot analysis, and produce a deliverable report.
- Provide transactional execution, change previews, post-execution verification, and rollback.

Whether and when to support macOS will be decided after validating the Windows product. Future clients should still be tailored to their platforms. They may share behavioral contracts, operation schemas, skill definitions, and test specifications without being forced to share the same implementation.

## Current prototype

- `src/agent-core`: a platform-independent Node ESM core that only creates, validates, and compiles versioned operation plans; it never manipulates Excel directly.
- `build_pivot_analysis`: covers structured planning through local Ollama, approval-scope validation, atomic-operation compilation, and reverse rollback on failure.
- `tests/agent-core`: 18 unit tests with no dependency on a real Ollama instance, network, or Excel.

Configure the environment using the [development setup](docs/development/setup_en.md) first. The Windows VSTO Host can only be built and verified on Windows.

## Documentation

- [Documentation index](docs/README_en.md)
- [Product vision](docs/vision/vision_en.md)
- [Product idea](docs/product/product-idea_en.md)
- [Technical roadmap](docs/architecture/technical-roadmap_en.md)
- [Reliability test strategy](docs/quality/test-strategy_en.md)
- [Development setup](docs/development/setup_en.md)

默认中文文档：[README.md](README.md)
