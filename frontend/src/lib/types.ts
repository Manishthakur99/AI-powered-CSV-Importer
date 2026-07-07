export interface CsvPreview {
  fileName: string;
  totalRows: number;
  headers: string[];
  preview: Record<string, string>[];
}

export interface CrmRecord {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: string;
  crm_note: string;
  data_source: string;
  possession_time: string;
  description: string;
}

export interface SkippedRecord {
  originalRow: Record<string, string>;
  reason: string;
}

export interface ImportProgress {
  batchNumber: number;
  totalBatches: number;
  processedRows: number;
  totalRows: number;
}

export interface ImportResult {
  totalImported: number;
  totalSkipped: number;
  records: CrmRecord[];
  skippedRecords: SkippedRecord[];
}

export type AppStep = "upload" | "preview" | "processing" | "results";