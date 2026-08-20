import {
  findPivotTable,
  findTable,
  findWorksheet,
  hasColumn,
  normalizeExcelName,
  PlanVersion,
  SkillName,
} from "./contracts.js";

const SUPPORTED_AGGREGATIONS = new Set(["sum", "average", "count"]);
const EXCEL_NAME_PATTERN = /^[^\\/:*?\[\]]{1,255}$/u;
const A1_ANCHOR_PATTERN = /^[A-Z]{1,3}[1-9]\d*$/u;

/**
 * Validates a user-approved pivot-analysis plan against a minimal workbook
 * snapshot. The function is pure so it is safe to run in unit tests and before
 * any Excel write operation.
 */
export function validatePivotAnalysisPlan(plan, workbook, approvedScope) {
  const diagnostics = [];
  const add = (code, path, message) => diagnostics.push({ code, path, message });

  if (!isObject(plan)) {
    add("PLAN_REQUIRED", "$", "任务计划必须是对象。");
    return invalid(diagnostics);
  }

  if (plan.version !== PlanVersion) {
    add("UNSUPPORTED_PLAN_VERSION", "version", `仅支持计划版本 ${PlanVersion}。`);
  }

  if (plan.skill !== SkillName.BuildPivotAnalysis) {
    add("UNSUPPORTED_SKILL", "skill", "当前校验器只支持 build_pivot_analysis。" );
  }

  validateWorkbookShape(workbook, add);
  validateScopeShape(approvedScope, add);

  const source = plan.source;
  if (!isObject(source)) {
    add("SOURCE_REQUIRED", "source", "必须指定透视表数据源。");
    return invalid(diagnostics);
  }

  const sourceWorksheet = requireText(source.worksheet, "source.worksheet", add);
  const sourceTableName = requireText(source.table, "source.table", add);
  const sourceSheet = sourceWorksheet ? findWorksheet(workbook, sourceWorksheet) : undefined;

  if (sourceWorksheet && !sourceSheet) {
    add("SOURCE_WORKSHEET_NOT_FOUND", "source.worksheet", `找不到工作表“${sourceWorksheet}”。`);
  }

  if (sourceWorksheet && !isAllowed(approvedScope?.readableWorksheets, sourceWorksheet)) {
    add("SOURCE_NOT_APPROVED", "source.worksheet", `未获批准读取工作表“${sourceWorksheet}”。`);
  }

  const sourceTable = sourceSheet && sourceTableName ? findTable(sourceSheet, sourceTableName) : undefined;
  if (sourceSheet && sourceTableName && !sourceTable) {
    add("SOURCE_TABLE_NOT_FOUND", "source.table", `工作表“${sourceWorksheet}”中找不到表“${sourceTableName}”。`);
  }

  const destination = plan.destination;
  if (!isObject(destination)) {
    add("DESTINATION_REQUIRED", "destination", "必须指定透视表目标位置。");
    return invalid(diagnostics);
  }

  const destinationWorksheet = requireText(destination.worksheet, "destination.worksheet", add);
  const destinationAnchor = requireText(destination.anchor, "destination.anchor", add);
  if (destinationAnchor && !A1_ANCHOR_PATTERN.test(destinationAnchor.toUpperCase())) {
    add("INVALID_DESTINATION_ANCHOR", "destination.anchor", "目标单元格必须是 A1 形式的地址。" );
  }

  const destinationSheet = destinationWorksheet ? findWorksheet(workbook, destinationWorksheet) : undefined;
  if (destinationWorksheet && destinationSheet) {
    if (!isAllowed(approvedScope?.writableWorksheets, destinationWorksheet)) {
      add("DESTINATION_NOT_APPROVED", "destination.worksheet", `未获批准修改工作表“${destinationWorksheet}”。`);
    }
    if (destinationSheet.protected) {
      add("DESTINATION_PROTECTED", "destination.worksheet", `工作表“${destinationWorksheet}”受到保护。`);
    }
  } else if (destinationWorksheet) {
    if (destination.createWorksheetIfMissing !== true) {
      add("DESTINATION_WORKSHEET_NOT_FOUND", "destination.worksheet", `找不到工作表“${destinationWorksheet}”，且计划未允许创建。`);
    }
    if (!isAllowed(approvedScope?.creatableWorksheets, destinationWorksheet)) {
      add("WORKSHEET_CREATION_NOT_APPROVED", "destination.worksheet", `未获批准创建工作表“${destinationWorksheet}”。`);
    }
  }

  const pivot = plan.pivot;
  if (!isObject(pivot)) {
    add("PIVOT_REQUIRED", "pivot", "必须指定透视表配置。");
    return invalid(diagnostics);
  }

  const pivotName = requireText(pivot.name, "pivot.name", add);
  if (pivotName && !EXCEL_NAME_PATTERN.test(pivotName)) {
    add("INVALID_PIVOT_NAME", "pivot.name", "透视表名称包含 Excel 不支持的字符。" );
  }

  if (!approvedScope?.allowCreatePivotTables) {
    add("PIVOT_CREATION_NOT_APPROVED", "pivot", "未获批准创建或更新透视表。" );
  }

  const roleFields = [
    ...validateFieldArray(pivot.rows, "pivot.rows", sourceTable, add),
    ...validateFieldArray(pivot.columns, "pivot.columns", sourceTable, add),
    ...validateFieldArray(pivot.filters, "pivot.filters", sourceTable, add),
  ];
  validateDuplicateRoleFields(roleFields, add);
  validateValueFields(pivot.values, sourceTable, add);

  if (destinationSheet && pivotName && findPivotTable(destinationSheet, pivotName)) {
    if (pivot.ifExists !== "replace") {
      add("PIVOT_NAME_CONFLICT", "pivot.name", `目标工作表中已存在透视表“${pivotName}”。`);
    } else if (!approvedScope?.allowReplaceExistingPivotTables) {
      add("PIVOT_REPLACEMENT_NOT_APPROVED", "pivot.ifExists", "未获批准替换已存在的透视表。" );
    }
  }

  return diagnostics.length === 0 ? { ok: true, diagnostics: [] } : invalid(diagnostics);
}

function validateWorkbookShape(workbook, add) {
  if (!isObject(workbook) || !Array.isArray(workbook.worksheets)) {
    add("WORKBOOK_SNAPSHOT_REQUIRED", "workbook", "工作簿快照必须包含 worksheets 数组。" );
  }
}

function validateScopeShape(scope, add) {
  if (!isObject(scope)) {
    add("APPROVAL_SCOPE_REQUIRED", "approvedScope", "执行前必须提供用户批准的范围。" );
  }
}

function validateFieldArray(fields, path, sourceTable, add) {
  if (!Array.isArray(fields)) {
    add("FIELD_LIST_REQUIRED", path, "字段列表必须是数组。" );
    return [];
  }

  const validFields = [];
  for (const [index, field] of fields.entries()) {
    if (typeof field !== "string" || field.trim().length === 0) {
      add("FIELD_REQUIRED", `${path}[${index}]`, "字段名称不能为空。" );
      continue;
    }
    if (sourceTable && !hasColumn(sourceTable, field)) {
      add("SOURCE_FIELD_NOT_FOUND", `${path}[${index}]`, `源表中找不到字段“${field}”。`);
      continue;
    }
    validFields.push({ field, path: `${path}[${index}]` });
  }
  return validFields;
}

function validateDuplicateRoleFields(roleFields, add) {
  const seen = new Map();
  for (const entry of roleFields) {
    const key = normalizeExcelName(entry.field);
    if (seen.has(key)) {
      add("DUPLICATE_PIVOT_ROLE_FIELD", entry.path, `字段“${entry.field}”不能同时出现在多个行、列或筛选角色中。`);
    } else {
      seen.set(key, entry.path);
    }
  }
}

function validateValueFields(valueFields, sourceTable, add) {
  if (!Array.isArray(valueFields) || valueFields.length === 0) {
    add("PIVOT_VALUE_REQUIRED", "pivot.values", "至少需要一个数值字段。" );
    return;
  }

  for (const [index, valueField] of valueFields.entries()) {
    const path = `pivot.values[${index}]`;
    if (!isObject(valueField)) {
      add("PIVOT_VALUE_INVALID", path, "数值字段必须是对象。" );
      continue;
    }
    const field = requireText(valueField.field, `${path}.field`, add);
    if (field && sourceTable && !hasColumn(sourceTable, field)) {
      add("SOURCE_FIELD_NOT_FOUND", `${path}.field`, `源表中找不到字段“${field}”。`);
    }
    if (!SUPPORTED_AGGREGATIONS.has(valueField.aggregation)) {
      add("UNSUPPORTED_AGGREGATION", `${path}.aggregation`, "仅支持 sum、average 和 count 聚合。" );
    }
  }
}

function requireText(value, path, add) {
  if (typeof value !== "string" || value.trim().length === 0) {
    add("TEXT_REQUIRED", path, "该字段不能为空。" );
    return undefined;
  }
  return value.trim();
}

function isAllowed(allowedNames, name) {
  return Array.isArray(allowedNames) && allowedNames.some(
    (allowedName) => normalizeExcelName(allowedName) === normalizeExcelName(name),
  );
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function invalid(diagnostics) {
  return { ok: false, diagnostics };
}
