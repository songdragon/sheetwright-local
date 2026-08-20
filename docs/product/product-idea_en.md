# Product Idea

## One-sentence definition

A local Excel operation agent that uses a small local model to understand tasks and deterministic Excel skills to complete them.

## Target users

The initial target is independent consultants and similar knowledge workers who:

- Perform most of their work in desktop Excel on Windows.
- Need to create client-ready complex tables, pivot analyses, and reports.
- Cannot or do not want to send client data to commercial model services.
- Do not have a dedicated data, automation, or IT team.
- Can install local software and models but should not need to understand model runtime parameters.

## The outcome users actually buy

Users are not buying access to a "4B model." They are buying a faster path to a correct, reviewable, and editable Excel deliverable.

Core Job to Be Done:

> When I need to produce an Excel deliverable from client data but cannot use cloud AI, I want to describe the desired outcome locally and have the tool safely complete the tedious Excel operations, so I can focus on judgment, communication, and review.

## Product principles

### 1. Start with complete workflows

The first version may support only a few task types, but each task must run from input to deliverable output. Creating a single cell formula is not the primary value proposition.

### 2. Complex capabilities live in the skill library

The small model understands intent, selects a skill, and fills parameters. Excel skills perform stable execution. Product capability should grow mainly by adding and improving skills, not by continually replacing the model with a larger one.

### 3. Excel is the calculation and presentation engine

The model does not calculate revenue, margins, or statistics. It decides which structures and formulas should be used, while Excel calculates, refreshes, and renders the results.

### 4. Plan before modification

The agent must separate reading, planning, and writing. Before a write operation, it presents an operation summary and impact scope and waits for approval.

### 5. Failure is a normal product state

Missing fields, protected sheets, occupied destinations, unsupported formulas, and invalid pivot sources must be explainable and recoverable product states.

## Initial complete workflows

### Workflow A: Build a clean data table

- Detect the data range and headers.
- Check empty columns, duplicate headers, and inconsistent data types.
- Create an Excel Table.
- Normalize date, currency, percentage, and text formats.
- Add calculated columns and let Excel calculate them.
- Configure filtering, sorting, frozen panes, column widths, and base styles.
- Configure the print area and page layout.

### Workflow B: Create a pivot analysis

- Validate that the source data is suitable for pivot analysis.
- Convert the source to a clean table when necessary.
- Create or update a PivotTable.
- Configure row, column, value, and filter fields.
- Configure aggregations such as sum, average, and count.
- Configure filters, totals, layout, and number formats.
- Refresh and verify the result.

### Workflow C: Produce a deliverable report

- Create a summary sheet.
- Create charts from tables or pivot results.
- Configure titles, legends, axes, data labels, and object placement.
- Apply consulting deliverable styles and conditional formatting.
- Configure print orientation, margins, repeating titles, and scaling.
- Check formula errors and layout conflicts.

## Capability layers

### Atomic operations

Atomic operations are implemented by a deterministic Excel executor, for example:

- Worksheets: create, rename, move, hide, and delete.
- Ranges: read, write, clear, copy, sort, filter, and resize.
- Tables: create, resize, add calculated columns, and apply styles.
- Formulas: write, fill, recalculate, and inspect errors.
- Formatting: number formats, fonts, colors, borders, alignment, and conditional formatting.
- PivotTables: create, configure fields, aggregate, filter, lay out, and refresh.
- Charts: create, bind data, choose type, format, and position.
- Pages: orientation, paper, margins, print area, repeating titles, and scaling.

### Workflow skills

Workflow skills compose atomic operations and contain preconditions, execution order, and acceptance conditions, for example:

- `build_clean_data_table`
- `build_pivot_analysis`
- `build_monthly_management_report`
- `build_variance_analysis`
- `reformat_client_workbook`
- `prepare_workbook_for_printing`

The model should prefer selecting a workflow skill over freely combining a large number of atomic operations.

## Proposed interaction

1. The user selects a workbook, sheet, or range and describes the goal.
2. The agent builds a workbook structure summary and reads only the content required for the task.
3. The agent produces a plan, assumptions, impact scope, and risk notes.
4. The user approves, modifies, or cancels the plan.
5. The executor takes a snapshot and runs the plan.
6. Excel recalculates and refreshes workbook objects.
7. The verifier compares the actual result with the plan's acceptance conditions.
8. On success, changes are retained and summarized. On failure, changes are rolled back and explained.

## Differentiation

- No commercial model account or token-based billing is required.
- The product completes a workbook instead of producing text or formula fragments.
- The plan language and skill library are designed specifically for small models.
- Formatting, reporting, and template capabilities target consulting deliverables.
- Every operation can explain what changed, why it changed, and how it can be recovered.
- Reliability is demonstrated through repeated testing of concrete tasks.

## Later product directions

- Save personal workflow templates from operations approved by the user.
- Extract reusable style and layout rules from reference workbooks.
- Offer prebuilt skill packs for consulting deliverables.
- Recommend and configure local models based on detected hardware.
- Design independent clients for other platforms after the Windows product is validated.

## Open questions

- What are the three most common deliverables produced by the first consultant cohort?
- Which Excel and Windows versions do they actually use?
- What minimum accuracy is acceptable for Chinese field understanding, task classification, and parameter generation on a 4B model?
- Which advanced Excel features require VSTO/COM in the first version, and which can wait?
- Do users prefer a one-time purchase, a subscription, or an open-source core with paid support?
