jest.mock("../geminiService");
const { extractBatch } = require("../geminiService");
const { processAllRows } = require("../batchProcessor");

describe("processAllRows", () => {
  afterEach(() => jest.clearAllMocks());

  test("splits rows into batches and aggregates success/skipped", async () => {
    extractBatch.mockResolvedValue([
      { email: "a@b.com", name: "A" },
      { _skip: true, _skip_reason: "no contact info" },
    ]);

    const rows = [
      { Name: "A", Email: "a@b.com" },
      { Name: "B", Email: "" },
    ];

    const { success, skipped } = await processAllRows(rows, ["Name", "Email"]);

    expect(success).toHaveLength(1);
    expect(skipped).toHaveLength(1);
    expect(skipped[0].reason).toBe("no contact info");
  });

  test("retries a failing batch up to MAX_RETRIES, then marks it skipped", async () => {
    extractBatch.mockRejectedValue(new Error("Gemini timeout"));

    const rows = [{ Name: "A", Email: "a@b.com" }];
    const { success, skipped } = await processAllRows(rows, ["Name", "Email"]);

    expect(extractBatch).toHaveBeenCalledTimes(3); // MAX_RETRIES
    expect(success).toHaveLength(0);
    expect(skipped).toHaveLength(1);
    expect(skipped[0].reason).toMatch(/failed after retries/i);
  });

  test("reports progress after each batch via onBatchDone", async () => {
    extractBatch.mockResolvedValue([{ email: "a@b.com" }]);
    const onBatchDone = jest.fn();

    await processAllRows([{ Email: "a@b.com" }], ["Email"], onBatchDone);

    expect(onBatchDone).toHaveBeenCalledWith(
      expect.objectContaining({ batchNumber: 1, totalRows: 1 })
    );
  });
});