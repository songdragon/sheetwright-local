# Technical Roadmap

## Confirmed architectural decisions

1. Stage one targets desktop Excel on Windows only.
2. Prefer C# VSTO/COM for direct access to Excel's native object model.
3. Connect to Ollama through `localhost` by default, primarily targeting local models around 4B parameters.
4. The first Agent Core implementation is a dependency-free local Node ESM runtime that communicates with the Windows Host through a versioned JSON protocol; it never calls the Excel API directly.
5. The model never generates and executes arbitrary C#, JavaScript, VBA, or system commands.
6. The model produces a constrained task plan, which a skill compiler converts into deterministic Excel operations.
7. Use a bounded read-plan-approve-execute-verify pipeline instead of an unbounded agent loop.
8. Excel performs formula calculation, pivot refresh, and native object rendering.
9. Other platforms are considered only after Windows product validation, and each future platform receives a separately designed client.

## High-level architecture

```text
Windows Excel
  └─ VSTO add-in: Ribbon, task pane, selection, and event integration
       ├─ Workbook indexer: structural, field, formula, and object summary
       ├─ Local agent core
       │    ├─ Ollama adapter
       │    ├─ Task planner
       │    ├─ Skill selection and parameter generation
       │    └─ Bounded repair
       ├─ Skill compiler: high-level skill → Excel operation plan
       ├─ Plan validator: permissions, references, conflicts, and preconditions
       ├─ Excel executor: native VSTO/COM object operations
       ├─ Transaction and rollback: snapshots, change sets, and recovery
       └─ Result verifier: recalculation, refresh, and postconditions
```

The Agent Core is currently implemented as a local Node ESM module so that protocol, validation, compilation, and transaction behavior can be unit tested without Windows Excel. The Windows VSTO Host will call it through a versioned JSON boundary. Module boundaries remain clear so that future platforms can reuse the protocol without reusing the client implementation.

## Core execution pipeline

### 1. Build a workbook index

Do not send an entire workbook directly to the model. Build a structural summary first:

- Workbook, worksheets, tables, and named ranges.
- Used ranges, headers, and inferred data types.
- Formula distribution and representative formula samples.
- Existing PivotTables, charts, filters, and conditional formatting.
- Merged cells, protection state, and potential overwrite regions.
- Current selection and ranges explicitly named by the user.

The model reads the summary first and requests specific ranges or sample rows only when needed.

### 2. Produce a high-level plan

The model outputs a workflow skill and parameters rather than arbitrary code. For example:

```json
{
  "skill": "build_pivot_analysis",
  "source": {
    "sheet": "Sales Detail",
    "table": "SalesData"
  },
  "destination": {
    "sheet": "Monthly Analysis",
    "anchor": "A3"
  },
  "pivot": {
    "rows": ["Region", "Product"],
    "columns": ["Month"],
    "values": [
      {"field": "Revenue", "aggregation": "sum"},
      {"field": "Gross Margin", "aggregation": "average"}
    ],
    "filters": ["Business Line"]
  }
}
```

The plan must conform to a versioned JSON Schema. Only a bounded number of model repair attempts are allowed. If those fail, stop and explain the issue to the user.

### 3. Compile and statically validate

The skill compiler converts the high-level plan into concrete operations and checks:

- Whether sheets, tables, fields, and ranges exist.
- Whether names are valid and conflict-free.
- Whether the source data is suitable for the requested operation.
- Whether the destination would overwrite existing content.
- Whether the workbook or worksheet is protected.
- Whether the installed Excel version supports the required capability.
- Whether operations exceed the user-approved scope.

### 4. Present the change plan

The user sees a semantic summary rather than low-level API calls:

- What will be read.
- What will be created, modified, or deleted.
- Which fields and business assumptions are used.
- Which regions may be overwritten.
- Whether a complete rollback is available.

### 5. Execute transactionally

- Record the pre-execution state or create a recoverable copy.
- Run atomic operations in dependency order.
- Record inputs, actual targets, and results for each step.
- Recalculate or refresh Excel at defined boundaries.
- Stop further writes immediately when an error occurs.

### 6. Verify postconditions and roll back

Verification includes:

- Whether new formula errors were introduced.
- Whether planned sheets, tables, PivotTables, and charts exist.
- Whether PivotTable fields, aggregations, and data sources match the plan.
- Whether output regions contain the expected structure and data types.
- Whether page settings, print areas, and object positions satisfy skill constraints.

Any critical postcondition failure should trigger rollback or enter an explicit user-assisted recovery state.

## Module boundaries

### Excel Host

- Ribbon and task pane.
- Current workbook, selection, and Excel events.
- User approval, cancellation, and progress feedback.
- No model-specific business logic.

### Workbook Indexer

- Converts the Excel object model into a compact, versioned workbook summary.
- Minimizes reads of sensitive content.
- Provides on-demand read operations for the model.

### Agent Core

- Manages Ollama models, system instructions, and structured output.
- Selects skills, fills parameters, and identifies ambiguity.
- Limits planning and repair attempts.
- Never operates Excel directly.

### Skill Library

- Defines skill parameters, preconditions, operation steps, and acceptance conditions.
- Encodes complex deliverable knowledge as testable software assets.
- Remains independent of any specific model.

### Excel Executor

- Accepts only validated, versioned operations.
- Uses VSTO/COM to call Excel's native object model.
- Standardizes name handling, COM object release, threading constraints, and error conversion.

### Transaction and Verification

- Calculates change sets and manages snapshots.
- Records execution logs.
- Performs recalculation, refresh, and semantic diffing.
- Owns failure recovery.

## Platform strategy

Cross-platform delivery is not an early goal. Platforms are not required to share UI or the Excel adapter.

Potentially shared assets:

- Versioned task plan and atomic operation schemas.
- Skill semantics, preconditions, and postconditions.
- Test scenarios, golden workbooks, and expected semantic diffs.
- Local model evaluation sets and prompting strategies.
- Audit log and security policy formats.

Platform-specific assets:

- Excel integration technology.
- Ribbon, task pane, and shortcut interactions.
- Installation, upgrade, and operating system permissions.
- Platform-specific capabilities and fallback behavior.

If macOS is considered later, first validate the APIs available in Excel for Mac, fully local communication options, and installation experience. Then choose a technology such as an Office.js-based add-in with a local companion. A shared frontend with Windows must not be treated as a requirement.

## Delivery stages

### Stage 0: Foundation validation

- Collect and anonymize real consulting deliverables.
- Build the first golden workbooks and task descriptions.
- Validate VSTO/COM coverage against target Excel versions.
- Compare candidate 4B models on skill selection and parameter generation.
- Define the first task plan schema and atomic operation protocol.

Exit criterion: at least one end-to-end task repeatedly produces the same semantic result on a fixed workbook.

### Stage 1: Windows MVP

- Windows installation and Excel Ribbon/task pane.
- A protocol bridge between the Windows VSTO Host and the local Agent Core.
- Ollama auto-detection, model listing, and connection diagnostics.
- Workbook indexer.
- Plan preview, approval, cancellation, and execution logging.
- `build_clean_data_table`.
- `build_pivot_analysis`.
- Basic transaction, verification, and rollback.
- Initial real-Excel integration tests.

Exit criterion: target users can reliably build a clean table and pivot analysis from their own data without developer intervention to repair the workbook.

### Stage 2: Deeper Windows deliverables

- `build_monthly_management_report`.
- Charts, conditional formatting, and page layout.
- Style extraction from reference workbooks.
- User workflow templates and skill parameter presets.
- Broader compatibility, performance, and recovery testing.

Stage two continues to deepen the Windows product by default. It does not automatically mean starting cross-platform work.

### Stage 3: Platform expansion decision

Use Windows validation results to decide whether to enter macOS or another platform. If approved, build an independent client and platform adapter and validate it against shared behavioral contracts and test suites.

## Non-functional requirements

### Local operation and security

- No cloud account required by default.
- No telemetry or workbook content sent to external services by default.
- Clearly display the current model endpoint and data boundary.
- Treat workbook content as untrusted input so hidden text or formulas cannot redefine agent instructions.
- Prohibit arbitrary code execution and undeclared network access.

### Compatibility

- Maintain a supported Windows, Excel, and Ollama version matrix.
- Every skill declares required Excel capabilities and fallback behavior.
- Unsupported workbook objects must be detected before execution.

### Performance

- Update the workbook index incrementally instead of rescanning the full workbook.
- Include only task-relevant information in model context.
- Long operations show progress and allow cancellation at safe points.
- Benchmark common 16 GB office computers and record degraded behavior on 8 GB machines.

## Open technical questions

- Which Excel versions and architectures are supported in the first release?
- Should VSTO deployment use MSI, ClickOnce, or another signed installer?
- Should rollback use inverse commands, hidden snapshots, temporary workbook copies, or a combination?
- Should the first agent core run in-process or as a separate local process?
- How should formula validity and semantic workbook diffs be tested without UI interaction?
- If enterprise intranet Ollama endpoints are allowed, how should authentication and data boundaries be presented?
