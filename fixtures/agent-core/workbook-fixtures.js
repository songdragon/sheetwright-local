import { PlanVersion, SkillName } from "../../src/agent-core/contracts.js";

export function salesWorkbook({ includeDestination = false, protectedDestination = false, existingPivot = false } = {}) {
  const worksheets = [
    {
      name: "销售明细",
      protected: false,
      tables: [
        {
          name: "SalesData",
          columns: ["地区", "产品", "月份", "销售额", "毛利率", "业务线"],
        },
      ],
      pivotTables: [],
    },
  ];

  if (includeDestination) {
    worksheets.push({
      name: "月度分析",
      protected: protectedDestination,
      tables: [],
      pivotTables: existingPivot ? [{ name: "MonthlySalesPivot" }] : [],
    });
  }

  return { worksheets };
}

export function approvedScope({ allowReplaceExistingPivotTables = false } = {}) {
  return {
    readableWorksheets: ["销售明细"],
    writableWorksheets: ["月度分析"],
    creatableWorksheets: ["月度分析"],
    allowCreatePivotTables: true,
    allowReplaceExistingPivotTables,
  };
}

export function pivotPlan(overrides = {}) {
  const plan = {
    version: PlanVersion,
    skill: SkillName.BuildPivotAnalysis,
    source: {
      worksheet: "销售明细",
      table: "SalesData",
    },
    destination: {
      worksheet: "月度分析",
      anchor: "A3",
      createWorksheetIfMissing: true,
    },
    pivot: {
      name: "MonthlySalesPivot",
      rows: ["地区", "产品"],
      columns: ["月份"],
      filters: ["业务线"],
      values: [
        { field: "销售额", aggregation: "sum" },
        { field: "毛利率", aggregation: "average" },
      ],
    },
  };

  return merge(plan, overrides);
}

function merge(target, overrides) {
  const result = structuredClone(target);
  for (const [key, value] of Object.entries(overrides)) {
    if (value && typeof value === "object" && !Array.isArray(value) && result[key] && typeof result[key] === "object") {
      result[key] = merge(result[key], value);
    } else {
      result[key] = value;
    }
  }
  return result;
}
