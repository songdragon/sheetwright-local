/**
 * Runs already-validated operations in order and compensates successful steps
 * in reverse order when any subsequent operation fails.
 */
export class TransactionRunner {
  constructor(executor) {
    if (!executor || typeof executor.execute !== "function" || typeof executor.rollback !== "function") {
      throw new TypeError("executor 必须实现 execute 和 rollback。");
    }
    this.executor = executor;
  }

  async run(operations) {
    const completed = [];
    let failedOperation;

    try {
      for (const operation of operations) {
        failedOperation = operation;
        const receipt = await this.executor.execute(operation);
        completed.push({ operation, receipt });
      }

      return {
        status: "succeeded",
        completedOperations: completed.map(({ operation }) => operation),
        rollbackFailures: [],
      };
    } catch (error) {
      const rollbackFailures = [];

      for (const completedOperation of [...completed].reverse()) {
        try {
          await this.executor.rollback(completedOperation.operation, completedOperation.receipt);
        } catch (rollbackError) {
          rollbackFailures.push({
            operation: completedOperation.operation,
            error: errorSummary(rollbackError),
          });
        }
      }

      return {
        status: "failed",
        failedOperation,
        error: errorSummary(error),
        completedOperations: completed.map(({ operation }) => operation),
        rolledBackOperations: completed.map(({ operation }) => operation).reverse(),
        rollbackFailures,
      };
    }
  }
}

function errorSummary(error) {
  if (error instanceof Error) {
    return { name: error.name, message: error.message };
  }
  return { name: "UnknownError", message: String(error) };
}
