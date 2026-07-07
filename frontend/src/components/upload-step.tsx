"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import { UploadCloud, FileWarning, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface UploadStepProps {
  onFileSelected: (file: File) => void;
  isProcessing?: boolean;
}

export function UploadStep({ onFileSelected, isProcessing }: UploadStepProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateAndSend = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      if (!file.name.toLowerCase().endsWith(".csv")) {
        setError("Only .csv files are supported.");
        return;
      }
      setError(null);
      onFileSelected(file);
    },
    [onFileSelected]
  );

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isProcessing) return;
    validateAndSend(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <motion.div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isProcessing) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        animate={{
          scale: isDragging ? 1.02 : 1,
          borderColor: isDragging ? "#22d3ee" : "rgba(148,163,184,0.35)",
        }}
        transition={{ duration: 0.15 }}
        className={cn(
          "relative w-full max-w-xl rounded-2xl border-2 border-dashed border-border",
          "bg-muted/40 backdrop-blur-sm px-10 py-16 text-center",
          isProcessing ? "cursor-wait" : "cursor-pointer hover:bg-muted/60 transition-colors"
        )}
        onClick={() => !isProcessing && document.getElementById("csv-input")?.click()}
      >
        <input
          id="csv-input"
          type="file"
          accept=".csv"
          className="hidden"
          disabled={isProcessing}
          onChange={(e) => validateAndSend(e.target.files?.[0])}
        />

        {isProcessing ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
            <p className="text-muted-foreground text-sm">Reading your file…</p>
          </div>
        ) : (
          <motion.div
            animate={{ y: isDragging ? -4 : 0 }}
            className="flex flex-col items-center gap-3"
          >
            <div className="rounded-full bg-cyan-400/10 p-4">
              <UploadCloud className="h-8 w-8 text-cyan-400" />
            </div>
            <p className="text-foreground font-medium">
              Drop your CSV here, or click to browse
            </p>
            <p className="text-muted-foreground text-sm">
              Facebook Ads, Google Ads, Excel exports, CRM dumps — any layout works.
            </p>
          </motion.div>
        )}
      </motion.div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 text-sm text-destructive"
        >
          <FileWarning className="h-4 w-4" />
          {error}
        </motion.div>
      )}
    </div>
  );
}