"use client";

import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import type { ImportProgress } from "@/lib/types";

export function ProcessingStep({ progress }: { progress: ImportProgress | null }) {
  const percent = progress
    ? Math.round((progress.processedRows / progress.totalRows) * 100)
    : 0;

  return (
    <div className="flex flex-col items-center gap-6 py-16">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
      >
        <Loader2 className="h-8 w-8 text-cyan-400" />
      </motion.div>

      <div className="flex flex-col items-center gap-2">
        <p className="text-slate-200 font-medium">
          Mapping your leads to CRM fields…
        </p>
        <p className="text-slate-500 text-sm">
          {progress
            ? `Batch ${progress.batchNumber} of ${progress.totalBatches} · ${progress.processedRows}/${progress.totalRows} rows`
            : "Starting up…"}
        </p>
      </div>

      <div className="w-full max-w-md h-2 rounded-full bg-slate-800 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-cyan-500 to-cyan-300"
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>
      <motion.p
        key={percent}
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-cyan-300 text-sm font-mono"
      >
        {percent}%
      </motion.p>
    </div>
  );
}