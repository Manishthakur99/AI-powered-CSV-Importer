# 📊 GrowEasy AI-Powered CSV Importer

An intelligent CRM lead importer that accepts CSV files in **any layout** — Facebook Lead Ads exports, Google Ads exports, Excel sheets, real-estate CRM dumps, or manually created spreadsheets — and uses **Gemini AI** to map arbitrary columns into GrowEasy's fixed CRM schema.

---

## 🚀 Live Demo

| Service | Link |
|---|---|
| **Frontend** | [ai-powered-csv-importer-six.vercel.app](https://ai-powered-csv-importer-six.vercel.app) |
| **Backend API** | [ai-powered-csv-importer-astk.onrender.com](https://ai-powered-csv-importer-astk.onrender.com) |

> ⚠️ **Note:** The backend is hosted on Render's free tier, which spins down after 15 minutes of inactivity. The first request after idling may take **30–50 seconds** while the server wakes up — please allow it a moment on first load.

---

## 🧱 Tech Stack

| Layer    | Tech |
|----------|------|
| Frontend | Next.js, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion, TanStack Table + Virtual, Papaparse, next-themes |
| Backend  | Node.js, Express, Multer, csv-parse |
| AI       | Google Gemini (`gemini-2.0-flash`) |
| Testing  | Jest |
| Deploy   | Vercel (frontend), Render (backend), Docker (local/optional) |

---

## ⚙️ How It Works

1. **Upload** — drag & drop or pick a CSV file of any layout.
2. **Preview** — the file is parsed entirely client-side (no AI, no backend call yet) and shown in a sticky-header, virtualized, scrollable table.
3. **Confirm & Import** — only now does the frontend call the backend.
4. **AI Extraction** — the backend re-parses the file (source of truth), splits rows into batches of 20, and sends each batch to Gemini with a prompt describing GrowEasy's CRM schema, allowed enum values, and field-mapping rules (multi-email/phone handling, skip-if-no-contact, date format, etc). Progress streams back to the frontend live via Server-Sent Events.
5. **Validation** — every AI-returned record is re-validated on the backend (enum values, date parseability, required contact info) before being accepted — the AI's output is never trusted blindly.
6. **Results** — successfully mapped records and skipped rows (with reasons) are shown in separate tabs, with totals and a CSV export option.

---

## 📁 Project Structure

```
groweasy-csv-importer/
├── backend/
│   ├── src/
│   │   ├── server.js              # Express app entrypoint
│   │   ├── routes/
│   │   │   ├── upload.js          # Parse-only preview endpoint
│   │   │   └── import.js          # Full AI-extraction endpoint (SSE)
│   │   ├── services/
│   │   │   ├── csvParser.js       # CSV -> row objects
│   │   │   ├── geminiService.js   # Gemini prompt + call
│   │   │   ├── batchProcessor.js  # Batching + retry logic
│   │   │   └── crmValidator.js    # Post-AI validation/normalization
│   │   ├── middleware/upload.js   # Multer config
│   │   └── services/__tests__/    # Jest unit tests
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/page.tsx           # Orchestrates upload -> preview -> processing -> results
│   │   ├── components/            # UploadStep, PreviewTable, ProcessingStep, ResultsTable, etc.
│   │   └── lib/                   # types, csvExport, utils
│   ├── Dockerfile
│   └── .env.local.example
└── docker-compose.yml
```

---

## 🛠️ Setup Instructions

### Prerequisites
- Node.js 20+
- A Gemini API key — get one free at https://aistudio.google.com/apikey

### 1. Clone and install
```bash
git clone https://github.com/Manishthakur99/AI-powered-CSV-Importer.git
cd groweasy-csv-importer
```

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env
# edit .env and paste your GEMINI_API_KEY
npm run dev
```
Backend runs on **http://localhost:5001**.

### 3. Frontend
```bash
cd frontend
npm install
cp .env.local.example .env.local
# .env.local already points to http://localhost:5001 by default
npm run dev
```
Frontend runs on **http://localhost:3000**.

### 4. Run with Docker (optional, runs both services together)
```bash
docker compose up --build
```

### 5. Run backend tests
```bash
cd backend
npm test
```

---

## 📡 API Reference

### `POST /api/upload`
Accepts a CSV file (`multipart/form-data`, field name `file`), parses it, and returns headers + a row preview. **No AI is invoked.**

```json
{
  "fileName": "leads.csv",
  "totalRows": 120,
  "headers": ["Name", "Email Address", "Phone"],
  "preview": [ { "Name": "John Doe", "Email Address": "john@example.com", "Phone": "9876543210" } ]
}
```

### `POST /api/import`
Accepts a CSV file, runs it through AI extraction in batches, and streams progress via **Server-Sent Events**:

- `event: start` — `{ totalRows }`
- `event: progress` — `{ batchNumber, totalBatches, processedRows, totalRows }`
- `event: done` — `{ totalImported, totalSkipped, records, skippedRecords }`
- `event: error` — `{ message }`

---

## 🧠 Design Decisions

- **Client-side preview parsing** — the spec requires no AI processing before confirmation, so the preview step (Step 2) parses purely in the browser with Papaparse. The backend does its own authoritative parse only after the user confirms.
- **SSE over polling/WebSockets** — a one-way progress stream fits this workflow without extra infrastructure, and works over a plain HTTPS POST.
- **Backend re-validates every AI output** — enum values (`crm_status`, `data_source`), date parseability, and the "must have email or mobile" rule are all enforced in code (`crmValidator.js`), not trusted from the model's output alone.
- **Retry with backoff** — failed Gemini batches are retried up to 3 times before the batch's rows are marked skipped, so a transient API hiccup doesn't silently drop leads.

---

## ⚠️ Known Limitations

- Render's free tier cold-starts after inactivity (see note above).
- Gemini API has rate limits on the free tier; very large CSVs may need a paid tier or a slower batch pace.

---

*Submitted for: **Software Developer Intern / Full-Time** — GrowEasy*
