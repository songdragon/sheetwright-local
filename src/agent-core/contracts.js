/**
 * Stable names shared by the planner, skill compiler, Excel hosts, and tests.
 * A host must reject operations whose type it doesn't explicitly support.
 */
export const SkillName = Object.freeze({
  BuildCleanDataTable: "build_clean_data_table",
  BuildPivotAnalysis: "build_pivot_analysis",
  BuildMonthlyManagementReport: "build_monthly_management_report",
});

export const OperationType = Object.freeze({
  CreateWorksheet: "create_worksheet",
  CreatePivotTable: "create_pivot_table",
  ConfigurePivotTable: "configure_pivot_table",
  RefreshPivotTable: "refresh_pivot_table",
  VerifyPivotTable: "verify_pivot_table",
});

export const PlanVersion = "1.0";

export function normalizeExcelName(value) {
  return typeof value === "string" ? value.trim().toLocaleLowerCase("en-US") : "";
}

export function findWorksheet(workbook, worksheetName) {
  const normalizedName = normalizeExcelName(worksheetName);
  return workbook?.worksheets?.find(
    (worksheet) => normalizeExcelName(worksheet.name) === normalizedName,
  );
}

export function findTable(worksheet, tableName) {
  const normalizedName = normalizeExcelName(tableName);
  return worksheet?.tables?.find(
    (table) => normalizeExcelName(table.name) === normalizedName,
  );
}

export function findPivotTable(worksheet, pivotTableName) {
  const normalizedName = normalizeExcelName(pivotTableName);
  return worksheet?.pivotTables?.find(
    (pivotTable) => normalizeExcelName(pivotTable.name) === normalizedName,
  );
}

export function hasColumn(table, columnName) {
  const normalizedName = normalizeExcelName(columnName);
  return table?.columns?.some((column) => normalizeExcelName(column) === normalizedName) ?? false;
}
