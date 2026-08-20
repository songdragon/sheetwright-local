import assert from "node:assert/strict";
import test from "node:test";

import { validatePivotAnalysisPlan } from "../../src/agent-core/validation.js";
import { approvedScope, pivotPlan, salesWorkbook } from "../../fixtures/agent-core/workbook-fixtures.js";

test("接受经过批准且引用存在的透视分析计划", () => {
  const result = validatePivotAnalysisPlan(pivotPlan(), salesWorkbook(), approvedScope());

  assert.equal(result.ok, true);
  assert.deepEqual(result.diagnostics, []);
});

test("拒绝源表中不存在的字段", () => {
  const plan = pivotPlan({ pivot: { rows: ["不存在的字段"] } });
  const result = validatePivotAnalysisPlan(plan, salesWorkbook(), approvedScope());

  assert.equal(result.ok, false);
  assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "SOURCE_FIELD_NOT_FOUND"));
});

test("拒绝不在用户批准范围内创建的工作表", () => {
  const plan = pivotPlan({ destination: { worksheet: "未批准的分析" } });
  const result = validatePivotAnalysisPlan(plan, salesWorkbook(), approvedScope());

  assert.equal(result.ok, false);
  assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "WORKSHEET_CREATION_NOT_APPROVED"));
});

test("拒绝替换现有透视表，除非用户明确批准", () => {
  const plan = pivotPlan({ pivot: { ifExists: "replace" } });
  const result = validatePivotAnalysisPlan(
    plan,
    salesWorkbook({ includeDestination: true, existingPivot: true }),
    approvedScope(),
  );

  assert.equal(result.ok, false);
  assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "PIVOT_REPLACEMENT_NOT_APPROVED"));
});

test("拒绝处于受保护工作表中的输出目标", () => {
  const result = validatePivotAnalysisPlan(
    pivotPlan(),
    salesWorkbook({ includeDestination: true, protectedDestination: true }),
    approvedScope(),
  );

  assert.equal(result.ok, false);
  assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "DESTINATION_PROTECTED"));
});
