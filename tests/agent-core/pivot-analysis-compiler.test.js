import assert from "node:assert/strict";
import test from "node:test";

import { compilePivotAnalysisPlan } from "../../src/agent-core/compiler.js";
import { OperationType } from "../../src/agent-core/contracts.js";
import { pivotPlan, salesWorkbook } from "../../fixtures/agent-core/workbook-fixtures.js";

test("目标工作表不存在时，先创建工作表再创建和配置透视表", () => {
  const operations = compilePivotAnalysisPlan(pivotPlan(), salesWorkbook());

  assert.deepEqual(
    operations.map((operation) => operation.type),
    [
      OperationType.CreateWorksheet,
      OperationType.CreatePivotTable,
      OperationType.ConfigurePivotTable,
      OperationType.RefreshPivotTable,
      OperationType.VerifyPivotTable,
    ],
  );
  assert.equal(operations[1].source.table, "SalesData");
  assert.equal(operations[1].destination.anchor, "A3");
  assert.deepEqual(operations[2].rows, ["地区", "产品"]);
  assert.deepEqual(operations[2].values, [
    { field: "销售额", aggregation: "sum" },
    { field: "毛利率", aggregation: "average" },
  ]);
});

test("目标工作表已存在时，不重复创建工作表", () => {
  const operations = compilePivotAnalysisPlan(
    pivotPlan(),
    salesWorkbook({ includeDestination: true }),
  );

  assert.equal(operations[0].type, OperationType.CreatePivotTable);
  assert.equal(operations.some((operation) => operation.type === OperationType.CreateWorksheet), false);
});

test("编译器会复制计划字段，避免后续调用方修改操作内容", () => {
  const plan = pivotPlan();
  const operations = compilePivotAnalysisPlan(plan, salesWorkbook());
  plan.pivot.rows.push("月份");
  plan.pivot.values[0].aggregation = "count";

  assert.deepEqual(operations[2].rows, ["地区", "产品"]);
  assert.equal(operations[2].values[0].aggregation, "sum");
});
