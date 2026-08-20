import { pivotAnalysisPlanSchema } from "./pivot-plan-schema.js";
import { validatePivotAnalysisPlan } from "./validation.js";

/**
 * Bounded planner for one skill. It may request a repaired structured plan, but
 * it never executes an operation and never runs an unbounded agent loop.
 */
export class PivotAnalysisPlanner {
  constructor({ client, maxRepairAttempts = 1 } = {}) {
    if (!client || typeof client.generateStructuredJson !== "function") {
      throw new TypeError("client 必须实现 generateStructuredJson。" );
    }
    if (!Number.isInteger(maxRepairAttempts) || maxRepairAttempts < 0) {
      throw new TypeError("maxRepairAttempts 必须是非负整数。" );
    }

    this.client = client;
    this.maxRepairAttempts = maxRepairAttempts;
  }

  async createPlan({ model, userRequest, workbook, approvedScope }) {
    const messages = initialMessages(userRequest, workbook, approvedScope);
    let latestPlan;
    let latestValidation;

    for (let attempt = 0; attempt <= this.maxRepairAttempts; attempt += 1) {
      latestPlan = await this.client.generateStructuredJson({
        model,
        messages,
        schema: pivotAnalysisPlanSchema,
      });
      latestValidation = validatePivotAnalysisPlan(latestPlan, workbook, approvedScope);

      if (latestValidation.ok) {
        return {
          status: "ready_for_confirmation",
          plan: latestPlan,
          attempts: attempt + 1,
          diagnostics: [],
        };
      }

      if (attempt === this.maxRepairAttempts) {
        return {
          status: "invalid_plan",
          plan: latestPlan,
          attempts: attempt + 1,
          diagnostics: latestValidation.diagnostics,
        };
      }

      messages.push({
        role: "assistant",
        content: JSON.stringify(latestPlan),
      });
      messages.push({
        role: "user",
        content: repairInstruction(latestValidation.diagnostics),
      });
    }

    throw new Error("无效的规划循环状态。" );
  }
}

export function buildWorkbookSummary(workbook) {
  return {
    worksheets: (workbook?.worksheets ?? []).map((worksheet) => ({
      name: worksheet.name,
      protected: Boolean(worksheet.protected),
      tables: (worksheet.tables ?? []).map((table) => ({
        name: table.name,
        columns: [...(table.columns ?? [])],
      })),
      pivotTables: (worksheet.pivotTables ?? []).map((pivotTable) => ({ name: pivotTable.name })),
    })),
  };
}

function initialMessages(userRequest, workbook, approvedScope) {
  return [
    {
      role: "system",
      content: [
        "你是本地 Excel 透视分析计划器。",
        "只能返回符合提供 JSON Schema 的计划，不得输出解释、代码、VBA 或网络请求。",
        "只能使用工作簿摘要中存在的字段与用户批准范围内的工作表。",
        "你的计划不会直接执行；所有写入必须等待用户确认。",
      ].join("\n"),
    },
    {
      role: "user",
      content: JSON.stringify({
        request: userRequest,
        workbook: buildWorkbookSummary(workbook),
        approvedScope,
      }),
    },
  ];
}

function repairInstruction(diagnostics) {
  return JSON.stringify({
    instruction: "上一个计划没有通过本地校验。仅返回修正后的完整 JSON 计划。",
    diagnostics,
  });
}
