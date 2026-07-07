const express = require("express");
const upload = require("../middleware/upload");
const { parseCsvBuffer } = require("../services/csvParser");
const { processAllRows } = require("../services/batchProcessor");

const router = express.Router();

router.post("/import", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  let headers, rows;
  try {
    const parsed = parseCsvBuffer(req.file.buffer);
    headers = parsed.headers;
    rows = parsed.rows;
  } catch (err) {
    return res.status(400).json({ error: "Failed to parse CSV: " + err.message });
  }

  if (rows.length === 0) {
    return res.status(400).json({ error: "CSV file is empty" });
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  const sendEvent = (eventName, data) => {
    res.write(`event: ${eventName}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  sendEvent("start", { totalRows: rows.length });

  try {
    const { success, skipped } = await processAllRows(rows, headers, (progress) => {
      sendEvent("progress", progress);
    });

    sendEvent("done", {
      totalImported: success.length,
      totalSkipped: skipped.length,
      records: success,
      skippedRecords: skipped,
    });
  } catch (err) {
    console.error("Import pipeline error:", err);
    sendEvent("error", { message: err.message || "Import failed" });
  } finally {
    res.end();
  }
});

module.exports = router;
