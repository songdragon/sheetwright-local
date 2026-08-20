# Reliability Test Strategy

## Quality objective

"Reliable" does not mean that the model understood a task successfully once. Within an explicitly supported task and environment scope, repeated runs over the same input must produce workbooks that satisfy the same semantic conditions. Every failure must be detectable, explainable, and recoverable.

Reliability is a product capability, not a test phase added before release.

## Test subjects

The system must validate four layers independently:

1. **Model planning**: whether the model selects the correct skill and produces valid parameters.
2. **Skill compilation**: whether a high-level plan is consistently converted into atomic operations.
3. **Excel execution**: whether workbook objects are correctly manipulated in real Excel.
4. **Result semantics**: whether the final workbook satisfies the required business structure and presentation.

Testing only whether the final file opens is insufficient. Binary identity of `.xlsx` files is also not a valid success criterion.

## Test layers

### 1. Schema and pure-logic unit tests

- Task plan JSON Schema validation.
- Field and range reference parsing.
- Name generation and conflict handling.
- Skill preconditions, compilation, and postconditions.
- Conversion from Excel errors to product errors.
- Impact scope and change summary generation.

These tests do not start Excel and should run quickly on every change.

### 2. Excel adapter contract tests

Use controlled Excel object doubles to verify:

- Each atomic operation calls the correct Excel object and parameters.
- Operation ordering satisfies dependencies.
- COM exceptions are accurately converted and stop execution.
- Cancellation and rollback paths do not continue writing.

### 3. Real Excel integration tests

Run on Windows test machines with supported Excel versions installed:

- Open a fixed input workbook.
- Execute a validated operation plan.
- Trigger recalculation and PivotTable refresh.
- Read workbook objects again.
- Generate a semantic diff and verification report.
- Avoid saving, or save only to an isolated test output directory.

### 4. Model repeatability tests

For every model, quantization, and prompt version:

- Run the same task multiple times.
- Record skill selection, parameters, repair attempts, and failure reasons.
- Compare structured plans semantically.
- Separate planning failures from execution failures.

The model does not need to produce byte-identical JSON, but it must produce equivalent, valid, and safe plans.

### 5. End-to-end user scenario tests

Start from natural-language input and cover planning, approval, execution, verification, and recovery. Real Excel UI tests should remain relatively few but cover critical user paths.

### 6. Security and locality tests

- Run core workflows with the network disconnected.
- Monitor outbound connections and verify that no undeclared data egress occurs.
- Treat hidden text, comments, formula text, and unusual sheet names as untrusted input.
- Verify that workbook content cannot redefine system instructions or expand execution privileges.
- Verify that the model cannot request arbitrary code execution or access unauthorized files.

## Golden workbooks

Every scenario contains:

```text
scenario/
  request.zh.md          # Chinese user request
  request_en.md          # English user request
  input.xlsx             # Fixed input
  expected.xlsx          # Reference output for human review
  expected.semantic.json # Required semantic conditions
  policy.json            # Allowed modification scope and objects
```

`expected.semantic.json` should describe:

- Sheets that must exist and must not exist.
- Names and key properties of tables, PivotTables, and charts.
- Formula patterns and fill ranges.
- Number formats, conditional formatting, and page settings.
- Regions that may and may not change.
- Formula error types that must not be introduced.

Semantic comparison takes precedence over binary file comparison because Excel may rewrite internal IDs, caches, and file ordering.

## Initial scenario matrix

### Data shapes

- Contiguous clean data.
- Blank rows, blank columns, and trailing notes.
- Duplicate and empty headers.
- Mixed date, numeric, and text values.
- Chinese, English, and mixed-language headers.
- Existing tables, PivotTables, and charts.
- Merged cells and hidden sheets.
- Protected worksheets and read-only workbooks.

### Workflows

- Convert a raw range into a clean Excel Table.
- Add a calculated column and fill formulas.
- Create a basic PivotTable.
- Create a PivotTable with multiple row/column levels and value fields.
- Update an existing PivotTable without creating a duplicate.
- Create and position a chart from pivot results.
- Configure conditional formatting and print layout.
- Stop or choose a safe location when the destination conflicts with existing content.

### Fault injection

- Ollama disconnects mid-task.
- The model outputs an invalid schema.
- A field is removed after planning but before execution.
- A worksheet becomes protected during execution.
- An Excel COM call throws midway through the operation sequence.
- PivotTable refresh fails.
- The user cancels at a safe cancellation point.

## Core acceptance criteria

The following apply to any workflow claimed as supported:

- **Zero out-of-plan changes**: no cells or objects outside the scope allowed by `policy.json` may be modified.
- **100% deterministic executor behavior**: the same valid plan over the same input produces the same semantic result.
- **Detectable failures**: a failed critical step must never be reported as success.
- **Verifiable rollback**: after an injected fault, the workbook semantics inside the rollback scope return to their pre-execution state.
- **No new critical formula errors**: unless explicitly allowed by the plan, no new `#REF!`, `#VALUE!`, `#DIV/0!`, or similar errors may appear.
- **Safe repeated execution**: rerunning a task must not unintentionally create duplicate sheets, tables, PivotTables, or charts.
- **Approval scope consistency**: actual changes cannot exceed the scope approved by the user.
- **Native, editable output**: PivotTables, charts, and formulas must remain native Excel objects rather than images or non-editable text.

Specific release thresholds for model planning accuracy and end-to-end success rate should be set after collecting the first real scenarios rather than inventing numbers without evidence.

## Model test matrix

Record at least:

- Model name and version.
- Parameter size and quantization.
- Ollama version.
- System instruction and schema versions.
- Temperature, context length, and hardware.
- First-pass success rate, repaired success rate, and average repair attempts.
- Planning latency, execution latency, and total latency.
- Failure type distribution.

A model upgrade must not replace the default directly. It must run through the same suite and be compared with the current baseline.

## Test cadence

- Every change: schema, skill compilation, and pure-logic tests.
- Daily or before merge: Excel adapter contract tests and critical real-Excel scenarios.
- Nightly: full golden workbook, model repeatability, and fault-injection suites.
- Before release: all supported versions, model baselines, security, and offline tests.
- New skill: add a failing test and golden workbook before implementing the capability.

## Failure taxonomy

Classify failures consistently as:

- `UNDERSTANDING_ERROR`: user intent or field semantics were misunderstood.
- `PLAN_SCHEMA_ERROR`: the plan does not conform to its schema.
- `PRECONDITION_ERROR`: source data or workbook state does not satisfy skill requirements.
- `APPROVAL_SCOPE_ERROR`: an operation exceeds the approved scope.
- `EXECUTION_ERROR`: an Excel API call failed.
- `VERIFICATION_ERROR`: execution completed but postconditions were not satisfied.
- `ROLLBACK_ERROR`: recovery did not restore the expected state.
- `ENVIRONMENT_ERROR`: Excel, Ollama, the model, or the system environment is incompatible.

Failure types must appear in local test reports and optional user-readable summaries, but must not be uploaded to an external service by default.
