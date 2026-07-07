"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, RotateCcw, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PreviewTable } from "@/components/preview-table";
import { downloadCrmCsv } from "@/lib/csvExport";
import type { CrmRecord } from "@/lib/types";
import type { ImportResult } from "@/lib/types";

const CRM_HEADERS = [
  "created_at", "name", "email", "country_code",
  "mobile_without_country_code", "company", "city", "state", "country",
  "lead_owner", "crm_status", "crm_note", "data_source",
  "possession_time", "description",
];

export function ResultsTable({
  result,
  onReset,
}: {
  result: ImportResult;
  onReset: () => void;
}) {
  const [tab, setTab] = useState<"success" | "skipped">("success");

  const skippedAsRows = result.skippedRecords.map((s) => ({
    ...s.originalRow,
    _reason: s.reason,
  }));
  const skippedHeaders =
    result.skippedRecords.length > 0
      ? [...Object.keys(result.skippedRecords[0].originalRow), "_reason"]
      : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:max-w-md">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-emerald-900/50 bg-emerald-950/30 px-5 py-4"
        >
          <div className="flex items-center gap-2 text-emerald-400 text-sm">
            <CheckCircle2 className="h-4 w-4" /> Imported
          </div>
          <p className="text-2xl font-semibold text-emerald-300 mt-1">
            {result.totalImported}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="rounded-xl border border-amber-900/50 bg-amber-950/30 px-5 py-4"
        >
          <div className="flex items-center gap-2 text-amber-400 text-sm">
            <XCircle className="h-4 w-4" /> Skipped
          </div>
          <p className="text-2xl font-semibold text-amber-300 mt-1">
            {result.totalSkipped}
          </p>
        </motion.div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-lg bg-muted p-1 border border-border w-fit">
          <button
            onClick={() => setTab("success")}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              tab === "success" ? "bg-background text-foreground" : "text-muted-foreground"
            }`}
          >
            Imported ({result.totalImported})
          </button>
          <button
            onClick={() => setTab("skipped")}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              tab === "skipped" ? "bg-background text-foreground" : "text-muted-foreground"
            }`}
          >
            Skipped ({result.totalSkipped})
          </button>
        </div>

        <div className="flex gap-2">
          {result.records.length > 0 && (
            <Button
              variant="outline"
              onClick={() => downloadCrmCsv(result.records)}
              className="gap-2"
            >
              <Download className="h-3.5 w-3.5" /> Download CSV
            </Button>
          )}
          <Button variant="outline" onClick={onReset} className="gap-2">
            <RotateCcw className="h-3.5 w-3.5" /> Import another file
          </Button>
        </div>
      </div>

      {tab === "success" ? (
        result.records.length > 0 ? (
          <PreviewTable headers={CRM_HEADERS} rows={result.records as unknown as Record<string, string>[]} />
        ) : (
          <p className="text-muted-foreground text-sm">No records were successfully imported.</p>
        )
      ) : result.skippedRecords.length > 0 ? (
        <PreviewTable headers={skippedHeaders} rows={skippedAsRows} />
      ) : (
        <p className="text-muted-foreground text-sm">Nothing was skipped — clean import 🎉</p>
      )}
    </div>
  );
}