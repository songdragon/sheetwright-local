# Product Vision

## Background

Many independent consultants depend on Excel for data preparation, operational analysis, financial modeling, and client deliverables. Network restrictions, account availability, cost, client confidentiality, or data compliance requirements may prevent them from using commercial model services such as ChatGPT, Claude, or DeepSeek.

Most local Excel AI products focus on chat, formula generation, or cell-level text processing. They may offer advice, but they do not behave like a reliable Excel operator that converts a natural-language goal into a complete, inspectable, and editable workbook.

## Vision

Give independent consultants who cannot use commercial cloud models a reliable Excel operation agent on their own computers.

The user describes the desired deliverable. The agent understands the existing workbook, proposes a plan, and, after approval, completes tables, formulas, formatting, PivotTables, charts, and page settings. It then verifies the result. Workbook content and model inference remain inside the user's controlled environment by default.

## Target experience

A user should be able to request:

> Build a monthly operating analysis from the Sales Detail sheet. Normalize field formats, add revenue and gross margin columns, create a PivotTable by region, product, and month, add a trend chart, apply conditional formatting to abnormal margins, and configure landscape printing to fit one page wide.

The agent should:

1. Understand the workbook structure and field meanings.
2. Ask questions only when a material ambiguity exists.
3. Show which sheets, ranges, PivotTables, and charts will be created or modified.
4. Operate Excel after user approval.
5. Let Excel calculate formulas and refresh PivotTables.
6. Check formula errors, missing objects, overwrite conflicts, and layout results.
7. Produce a change summary on success or restore the prior state on failure.

## Core promises

- **Operate, not merely answer**: the output is a modified Excel workbook.
- **Complex but bounded**: support complete table, pivot analysis, and reporting workflows without unbounded autonomous loops.
- **Locally usable**: connect to user-controlled local models by default, with no commercial model account required.
- **Reviewable results**: important changes can be previewed before execution and traced afterward.
- **Recoverable failures**: a failure must not silently damage the workbook.
- **Platform experience first**: platforms may use different technologies and interactions while meeting the same quality bar.

## Explicit non-goals

- Do not position the product as a collection of AI worksheet functions.
- Do not treat chat answers or operational advice as the final deliverable.
- Do not ask the model to perform financial or statistical arithmetic.
- Do not execute arbitrary model-generated code, VBA, or system commands.
- Do not perform broad workbook edits without user approval.
- Do not sacrifice Excel integration depth on a platform merely to reuse code or UI.

## Long-term direction

The product will first be validated in desktop Excel on Windows. Other platforms should be considered only after core workflows, reliability, and user value are proven.

Future platforms should not be simple ports of one shared plugin. Each platform should have an appropriate client and Excel adapter. The following may be shared across platforms:

- Product semantics and behavioral contracts.
- Excel operation schemas and skill definitions.
- Test scenarios, golden workbooks, and acceptance criteria.
- Security boundaries and audit formats.

Client implementation, installation, shortcuts, window interactions, and the underlying Excel API may be designed separately.

## Definition of success

The vision is validated when an independent consultant can repeatedly produce an editable, reviewable, client-ready Excel workbook through natural language without uploading client data, and chooses to use the product in daily project work.
