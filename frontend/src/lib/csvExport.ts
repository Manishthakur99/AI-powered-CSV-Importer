import type { CrmRecord } from "./types";

const CRM_HEADERS: (keyof CrmRecord)[] = [
  "created_at", "name", "email", "country_code",
  "mobile_without_country_code", "company", "city", "state", "country",
  "lead_owner", "crm_status", "crm_note", "data_source",
  "possession_time", "description",
];

function escapeCsvValue(value: string): string {
  const str = String(value ?? "");
  // Escape embedded newlines (spec requirement), quotes, and commas
  const escaped = str.replace(/\r?\n/g, "\\n").replace(/"/g, '""');
  return /[",]/.test(escaped) ? `"${escaped}"` : escaped;
}

export function downloadCrmCsv(records: CrmRecord[], fileName = "groweasy-crm-import.csv") {
  const headerRow = CRM_HEADERS.join(",");
  const dataRows = records.map((rec) =>
    CRM_HEADERS.map((h) => escapeCsvValue(rec[h] as string)).join(",")
  );
  const csvContent = [headerRow, ...dataRows].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}