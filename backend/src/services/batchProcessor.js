const { extractBatch } = require("./geminiService");
const { validateRecord } = require("./crmValidator");

const BATCH_SIZE = 20;
const MAX_RETRIES = 3;

function chunkRows(rows, size) {
  const chunks = [];
  for (let i = 0; i < rows.length; i += size) {
    chunks.push(rows.slice(i, i + size));
  }
  return chunks;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Runs one batch through Gemini with retry + exponential backoff.
 */
async function processBatchWithRetry(rows, headers, batchIndex) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const records = await extractBatch(rows, headers);
      if (records.length !== rows.length) {
        // Model dropped/added rows — treat as a failed attempt, retry
        throw new Error(
          `Row count mismatch: sent ${rows.length}, got ${records.length}`
        );
      }
      return records;
    } catch (err) {
      lastError = err;
      console.warn(
        `Batch ${batchIndex} attempt ${attempt} failed: ${err.message}`
      );
      if (attempt < MAX_RETRIES) {
        await sleep(500 * attempt); // simple backoff: 500ms, 1000ms
      }
    }
  }
  // All retries exhausted — mark every row in this batch as skipped
  console.error(`Batch ${batchIndex} failed after ${MAX_RETRIES} attempts:`, lastError.message);
  return rows.map(() => ({ _skip: true, _skip_reason: "AI extraction failed after retries" }));
}

/**
 * Processes all rows in batches, validates each result, and returns
 * aggregated success/skipped lists. Calls onBatchDone(progress) after
 * each batch so the caller can stream progress to the client.
 */
async function processAllRows(rows, headers, onBatchDone) {
  const chunks = chunkRows(rows, BATCH_SIZE);
  const success = [];
  const skipped = [];

  for (let i = 0; i < chunks.length; i++) {
    const rawResults = await processBatchWithRetry(chunks[i], headers, i + 1);

    rawResults.forEach((rec, idx) => {
      const { valid, record, reason } = validateRecord(rec);
      if (valid) {
        success.push(record);
      } else {
        skipped.push({ originalRow: chunks[i][idx], reason });
      }
    });

    if (onBatchDone) {
      onBatchDone({
        batchNumber: i + 1,
        totalBatches: chunks.length,
        processedRows: (i + 1) * BATCH_SIZE > rows.length ? rows.length : (i + 1) * BATCH_SIZE,
        totalRows: rows.length,
      });
    }
  }

  return { success, skipped };
}

module.exports = { processAllRows };