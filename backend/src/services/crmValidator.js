const ALLOWED_STATUS = [
  "GOOD_LEAD_FOLLOW_UP",
  "DID_NOT_CONNECT",
  "BAD_LEAD",
  "SALE_DONE",
];

const ALLOWED_SOURCES = [
  "leads_on_demand",
  "meridian_tower",
  "eden_park",
  "varah_swamy",
  "sarjapur_plots",
];

const CRM_FIELDS = [
  "created_at", "name", "email", "country_code",
  "mobile_without_country_code", "company", "city", "state", "country",
  "lead_owner", "crm_status", "crm_note", "data_source",
  "possession_time", "description",
];

function isValidDate(value) {
  if (!value) return false;
  const d = new Date(value);
  return !isNaN(d.getTime());
}

/**
 * Validates and normalizes a single AI-mapped record.
 * Returns { valid: true, record } or { valid: false, reason }
 */
function validateRecord(record) {
  if (!record || typeof record !== "object") {
    return { valid: false, reason: "Malformed record from AI" };
  }

  // Explicit skip decided by the model
  if (record._skip === true) {
    return { valid: false, reason: record._skip_reason || "Skipped by AI (no email/mobile)" };
  }

  const hasEmail = !!(record.email && record.email.trim());
  const hasMobile = !!(record.mobile_without_country_code && String(record.mobile_without_country_code).trim());

  // Hard rule from spec: must have email OR mobile, else skip
  if (!hasEmail && !hasMobile) {
    return { valid: false, reason: "No email or mobile number found" };
  }

  // Build a clean, schema-locked record (drop any stray keys the model added)
  const clean = {};
  for (const field of CRM_FIELDS) {
    clean[field] = record[field] ?? "";
  }

  // Enforce enum: crm_status
  if (clean.crm_status && !ALLOWED_STATUS.includes(clean.crm_status)) {
    clean.crm_note = clean.crm_note
      ? `${clean.crm_note} | Original status: ${clean.crm_status}`
      : `Original status: ${clean.crm_status}`;
    clean.crm_status = "";
  }

  // Enforce enum: data_source
  if (clean.data_source && !ALLOWED_SOURCES.includes(clean.data_source)) {
    clean.data_source = "";
  }

  // Enforce valid created_at (must work with `new Date()`)
  if (clean.created_at && !isValidDate(clean.created_at)) {
    clean.crm_note = clean.crm_note
      ? `${clean.crm_note} | Original date: ${clean.created_at}`
      : `Original date: ${clean.created_at}`;
    clean.created_at = "";
  }

  // Flatten any accidental newlines so CSV stays valid
  for (const key of Object.keys(clean)) {
    if (typeof clean[key] === "string") {
      clean[key] = clean[key].replace(/\r?\n/g, "\\n");
    }
  }

  return { valid: true, record: clean };
}

module.exports = { validateRecord, ALLOWED_STATUS, ALLOWED_SOURCES, CRM_FIELDS };