"use client";

import { useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Papa from "papaparse";
import { UploadStep } from "@/components/upload-step";
import { PreviewTable } from "@/components/preview-table";
import { Button } from "@/components/ui/button";
import { Stepper } from "@/components/stepper";
import { ProcessingStep } from "@/components/processing-step";
import { ResultsTable } from "@/components/results-table";
import { ThemeToggle } from "@/components/theme-toggle";
import type { AppStep, ImportProgress, ImportResult } from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

function parseCsvClientSide(
  file: File
): Promise<{ headers: string[]; rows: Record<string, string>[] }> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        resolve({
          headers: results.meta.fields || [],
          rows: results.data as Record<string, string>[],
        });
      },
      error: reject,
    });
  });
}

export default function Home() {
  const [step, setStep] = useState<AppStep>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [csvData, setCsvData] = useState<{ headers: string[]; rows: Record<string, string>[] } | null>(null);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);

  const handleFileSelected = useCallback(async (selected: File) => {
  setFile(selected);
  setError(null);
  setIsParsingFile(true);
  try {
    const parsed = await parseCsvClientSide(selected);
    if (parsed.rows.length === 0) {
      setError("This CSV appears to be empty.");
      return;
    }
    setCsvData(parsed);
    setStep("preview");
  } catch {
    setError("Couldn't parse this file. Is it a valid CSV?");
  } finally {
    setIsParsingFile(false);
  }
}, []);

  const handleConfirm = useCallback(async () => {
    if (!file) return;
    setStep("processing");
    setProgress(null);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_URL}/api/import`, {
        method: "POST",
        body: formData,
      });

      if (!response.body) throw new Error("No response stream from server");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // SSE messages are separated by \n\n
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";

        for (const part of parts) {
          const eventMatch = part.match(/^event: (.+)$/m);
          const dataMatch = part.match(/^data: (.+)$/m);
          if (!eventMatch || !dataMatch) continue;

          const eventName = eventMatch[1];
          const data = JSON.parse(dataMatch[1]);

          if (eventName === "progress") setProgress(data as ImportProgress);
          if (eventName === "done") {
            setResult(data as ImportResult);
            setStep("results");
          }
          if (eventName === "error") throw new Error(data.message);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
      setStep("preview"); // fall back so user can retry
    }
  }, [file]);

  const handleReset = () => {
    setStep("upload");
    setFile(null);
    setCsvData(null);
    setProgress(null);
    setResult(null);
    setError(null);
  };

  return (
    <main className="min-h-screen bg-background text-foreground px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl flex flex-col gap-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
  <div className="flex flex-col gap-2">
    <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">GrowEasy CSV Importer</h1>
    <p className="text-muted-foreground text-sm">
      Upload any lead export — we'll map it to your CRM automatically.
    </p>
  </div>
  <ThemeToggle />
</header>

        <Stepper current={step} />

        {error && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          {step === "upload" && (
  <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <UploadStep onFileSelected={handleFileSelected} isProcessing={isParsingFile} />
  </motion.div>
)}

          {step === "preview" && csvData && (
            <motion.div key="preview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
  <p className="text-sm text-muted-foreground">
    <span className="text-foreground font-medium">{file?.name}</span> — {csvData.rows.length} rows detected
  </p>
  <div className="flex gap-2">
    <Button variant="ghost" onClick={handleReset}>Cancel</Button>
    <Button onClick={handleConfirm}>Confirm & Import</Button>
  </div>
</div>
              <PreviewTable headers={csvData.headers} rows={csvData.rows} />
            </motion.div>
          )}

          {step === "processing" && (
  <motion.div key="processing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <ProcessingStep progress={progress} />
  </motion.div>
)}

{step === "results" && result && (
  <motion.div key="results" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
    <ResultsTable result={result} onReset={handleReset} />
  </motion.div>
)}
        </AnimatePresence>
      </div>
    </main>
  );
}