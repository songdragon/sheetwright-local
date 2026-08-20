import { findWorksheet, OperationType } from "./contracts.js";

/**
 * Compiles a validated high-level pivot plan into deterministic host operations.
 * The Windows VSTO adapter will map these operations to Excel COM calls.
 */
export function compilePivotAnalysisPlan(plan, workbook) {
  const operations = [];
  const destinationExists = Boolean(findWorksheet(workbook, plan.destination.worksheet));

  if (!destinationExists) {
    operations.push({
      id: "worksheet.create.destination",
      type: OperationType.CreateWorksheet,
      worksheet: plan.destination.worksheet,
      onConflict: "fail",
    });
  }

  operations.push({
    id: "pivot.create",
    type: OperationType.CreatePivotTable,
    pivotTable: plan.pivot.name,
    source: {
      worksheet: plan.source.worksheet,
      table: plan.source.table,
    },
    destination: {
      worksheet: plan.destination.worksheet,
      anchor: plan.destination.anchor.toUpperCase(),
    },
    ifExists: plan.pivot.ifExists ?? "fail",
  });

  operations.push({
    id: "pivot.configure",
    type: OperationType.ConfigurePivotTable,
    pivotTable: plan.pivot.name,
    worksheet: plan.destination.worksheet,
    rows: [...plan.pivot.rows],
    columns: [...plan.pivot.columns],
    filters: [...plan.pivot.filters],
    values: plan.pivot.values.map((value) => ({ ...value })),
  });

  operations.push({
    id: "pivot.refresh",
    type: OperationType.RefreshPivotTable,
    pivotTable: plan.pivot.name,
    worksheet: plan.destination.worksheet,
  });

  operations.push({
    id: "pivot.verify",
    type: OperationType.VerifyPivotTable,
    pivotTable: plan.pivot.name,
    worksheet: plan.destination.worksheet,
    expected: {
      source: {
        worksheet: plan.source.worksheet,
        table: plan.source.table,
      },
      rows: [...plan.pivot.rows],
      columns: [...plan.pivot.columns],
      filters: [...plan.pivot.filters],
      values: plan.pivot.values.map((value) => ({ ...value })),
    },
  });

  return operations;
}
