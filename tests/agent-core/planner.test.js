import assert from "node:assert/strict";
import test from "node:test";

import { PivotAnalysisPlanner } from "../../src/agent-core/planner.js";
import { approvedScope, pivotPlan, salesWorkbook } from "../../fixtures/agent-core/workbook-fixtures.js";

test("首个结构化计划通过本地校验时进入待确认状态", async () => {
  const client = new StubClient([pivotPlan()]);
  const planner = new PivotAnalysisPlanner({ client });

  const result = await planner.createPlan({
    model: "qwen3.5:4b",
    userRequest: "创建地区和产品维度的月度销售透视表。",
    workbook: salesWorkbook(),
    approvedScope: approvedScope(),
  });

  assert.equal(result.status, "ready_for_confirmation");
  assert.equal(result.attempts, 1);
  assert.equal(client.calls.length, 1);
  assert.equal(client.calls[0].schema.type, "object");
});

test("首次计划不合法时只请求一次修复，并接受修复后的合法计划", async () => {
  const invalidPlan = pivotPlan({ pivot: { rows: ["不存在字段"] } });
  const client = new StubClient([invalidPlan, pivotPlan()]);
  const planner = new PivotAnalysisPlanner({ client, maxRepairAttempts: 1 });

  const result = await planner.createPlan({
    model: "qwen3.5:4b",
    userRequest: "创建销售透视表。",
    workbook: salesWorkbook(),
    approvedScope: approvedScope(),
  });

  assert.equal(result.status, "ready_for_confirmation");
  assert.equal(result.attempts, 2);
  assert.equal(client.calls.length, 2);
  assert.equal(client.calls[1].messages.at(-1).role, "user");
  assert.match(client.calls[1].messages.at(-1).content, /没有通过本地校验/u);
});

test("超过修复上限后停止，不执行任何 Excel 操作", async () => {
  const invalidPlan = pivotPlan({ pivot: { rows: ["不存在字段"] } });
  const client = new StubClient([invalidPlan, invalidPlan]);
  const planner = new PivotAnalysisPlanner({ client, maxRepairAttempts: 1 });

  const result = await planner.createPlan({
    model: "qwen3.5:4b",
    userRequest: "创建销售透视表。",
    workbook: salesWorkbook(),
    approvedScope: approvedScope(),
  });

  assert.equal(result.status, "invalid_plan");
  assert.equal(result.attempts, 2);
  assert.equal(result.diagnostics[0].code, "SOURCE_FIELD_NOT_FOUND");
});

class StubClient {
  constructor(plans) {
    this.plans = [...plans];
    this.calls = [];
  }

  async generateStructuredJson(arguments_) {
    this.calls.push(arguments_);
    return this.plans.shift();
  }
}
