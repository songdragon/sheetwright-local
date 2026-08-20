import assert from "node:assert/strict";
import test from "node:test";

import { TransactionRunner } from "../../src/agent-core/transaction.js";

test("成功时按顺序执行操作且不回滚", async () => {
  const events = [];
  const runner = new TransactionRunner({
    async execute(operation) {
      events.push(`execute:${operation.id}`);
      return { operationId: operation.id };
    },
    async rollback(operation) {
      events.push(`rollback:${operation.id}`);
    },
  });

  const result = await runner.run([{ id: "one" }, { id: "two" }]);

  assert.equal(result.status, "succeeded");
  assert.deepEqual(events, ["execute:one", "execute:two"]);
  assert.equal(result.rollbackFailures.length, 0);
});

test("执行失败时按反向顺序回滚已完成的操作", async () => {
  const events = [];
  const runner = new TransactionRunner({
    async execute(operation) {
      events.push(`execute:${operation.id}`);
      if (operation.id === "three") {
        throw new Error("Excel COM call failed");
      }
      return { operationId: operation.id };
    },
    async rollback(operation) {
      events.push(`rollback:${operation.id}`);
    },
  });

  const result = await runner.run([{ id: "one" }, { id: "two" }, { id: "three" }]);

  assert.equal(result.status, "failed");
  assert.equal(result.failedOperation.id, "three");
  assert.equal(result.error.message, "Excel COM call failed");
  assert.deepEqual(events, [
    "execute:one",
    "execute:two",
    "execute:three",
    "rollback:two",
    "rollback:one",
  ]);
  assert.deepEqual(result.rolledBackOperations.map((operation) => operation.id), ["two", "one"]);
});

test("回滚失败会被保留在执行结果中", async () => {
  const runner = new TransactionRunner({
    async execute(operation) {
      if (operation.id === "two") {
        throw new Error("failure");
      }
      return { operationId: operation.id };
    },
    async rollback() {
      throw new Error("rollback failure");
    },
  });

  const result = await runner.run([{ id: "one" }, { id: "two" }]);

  assert.equal(result.status, "failed");
  assert.equal(result.rollbackFailures.length, 1);
  assert.equal(result.rollbackFailures[0].error.message, "rollback failure");
});
