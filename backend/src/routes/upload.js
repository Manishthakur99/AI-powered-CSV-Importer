const express = require("express");
const upload = require("../middleware/upload");
const { parseCsvBuffer } = require("../services/csvParser");

const router = express.Router();

router.post("/upload", upload.single("file"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const { headers, rows } = parseCsvBuffer(req.file.buffer);

    if (rows.length === 0) {
      return res.status(400).json({ error: "CSV file is empty" });
    }

    return res.json({
      fileName: req.file.originalname,
      totalRows: rows.length,
      headers,
      preview: rows.slice(0, 50), // send first 50 rows for preview
    });
  } catch (err) {
    console.error("Upload parse error:", err);
    return res.status(400).json({ error: err.message || "Failed to parse CSV" });
  }
});

module.exports = router;