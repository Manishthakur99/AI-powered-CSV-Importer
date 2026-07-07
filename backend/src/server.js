require("dotenv").config();
const express = require("express");
const cors = require("cors");
const uploadRoute = require("./routes/upload");
const importRoute = require("./routes/import");

const app = express();
app.use(cors({
  origin: [
    "http://localhost:3000",
    "https://ai-powered-csv-importer.vercel.app" // apna actual Vercel URL yahan daalo
  ]
}));
app.use(express.json());

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/api", uploadRoute);
app.use("/api", importRoute);

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  if (err.message?.includes("Only .csv files are allowed")) {
    return res.status(400).json({ error: err.message });
  }
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ error: "File too large. Max size is 10MB." });
  }
  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));