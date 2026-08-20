import { PlanVersion, SkillName } from "./contracts.js";

/**
 * JSON Schema passed to Ollama structured output. Workbook-specific names are
 * verified after generation against the local workbook snapshot.
 */
export const pivotAnalysisPlanSchema = Object.freeze({
  type: "object",
  additionalProperties: false,
  required: ["version", "skill", "source", "destination", "pivot"],
  properties: {
    version: { const: PlanVersion },
    skill: { const: SkillName.BuildPivotAnalysis },
    source: {
      type: "object",
      additionalProperties: false,
      required: ["worksheet", "table"],
      properties: {
        worksheet: { type: "string", minLength: 1 },
        table: { type: "string", minLength: 1 },
      },
    },
    destination: {
      type: "object",
      additionalProperties: false,
      required: ["worksheet", "anchor", "createWorksheetIfMissing"],
      properties: {
        worksheet: { type: "string", minLength: 1 },
        anchor: { type: "string", pattern: "^[A-Z]{1,3}[1-9][0-9]*$" },
        createWorksheetIfMissing: { type: "boolean" },
      },
    },
    pivot: {
      type: "object",
      additionalProperties: false,
      required: ["name", "rows", "columns", "filters", "values"],
      properties: {
        name: { type: "string", minLength: 1 },
        ifExists: { enum: ["fail", "replace"] },
        rows: { type: "array", items: { type: "string", minLength: 1 } },
        columns: { type: "array", items: { type: "string", minLength: 1 } },
        filters: { type: "array", items: { type: "string", minLength: 1 } },
        values: {
          type: "array",
          minItems: 1,
          items: {
            type: "object",
            additionalProperties: false,
            required: ["field", "aggregation"],
            properties: {
              field: { type: "string", minLength: 1 },
              aggregation: { enum: ["sum", "average", "count"] },
            },
          },
        },
      },
    },
  },
});
