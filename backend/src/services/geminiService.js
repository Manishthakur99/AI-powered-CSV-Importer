const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({
  model: "gemini-2.0-flash",
  generationConfig: {
    responseMimeType: "application/json", // forces valid JSON, no markdown fences
  },
});

const SYSTEM_INSTRUCTIONS = `
You are a CRM data-mapping engine for GrowEasy. You receive raw CSV rows with
ARBITRARY, UNKNOWN column names (could be from Facebook Lead Ads, Google Ads,
Excel exports, real-estate CRMs, or manual spreadsheets). Map each row into
GrowEasy's fixed CRM schema using context, not exact column-name matching —
column names may be abbreviated, misspelled, or in a different language.

Return a JSON object of the shape:
{ "records": [ { ...mapped fields..., "_skip": boolean, "_skip_reason": string|null } ] }

One entry per input row, IN THE SAME ORDER as given. Never drop a row silently
 — if it can't be mapped, set "_skip": true with a reason instead.

TARGET FIELDS per record:
- created_at: lead creation date/time, must be parseable by JS \`new Date()\`.
  Use null if no date exists in the row.
- name: lead's full name.
- email: the PRIMARY email only.
- country_code: e.g. "+91". Infer from phone format/locale context. Leave ""
  if you cannot infer it confidently.
- mobile_without_country_code: primary phone, digits only, no country code.
- company, city, state, country: as found.
- lead_owner: agent/owner responsible for the lead (often an email).
- crm_status: EXACTLY one of ["GOOD_LEAD_FOLLOW_UP","DID_NOT_CONNECT","BAD_LEAD","SALE_DONE"],
  inferred from any status/remarks column. If no signal at all, use "".
- crm_note: secondary emails/phones, remarks, follow-up notes, anything
  useful that doesn't fit elsewhere. Must be single-line (escape newlines as \\n).
- data_source: EXACTLY one of ["leads_on_demand","meridian_tower","eden_park",
  "varah_swamy","sarjapur_plots"] if confidently matched, else "".
- possession_time: property possession timeframe if present, else "".
- description: any extra descriptive text, else "".

RULES:
1. If multiple emails exist in a row: first one -> "email", rest appended
   into "crm_note" (comma-separated, prefixed "Other emails: ").
2. If multiple phone numbers exist: first -> "mobile_without_country_code",
   rest appended into "crm_note" (prefixed "Other numbers: ").
3. SKIP a record (set "_skip": true) ONLY if it has NEITHER a usable email
   NOR a usable phone number.
4. Never invent data that isn't implied by the row.
5. Output ONLY the JSON object. No markdown, no commentary.
`;

/**
 * Sends one batch of raw CSV rows to Gemini and returns mapped CRM records.
 * @param {Array<Object>} rows - raw row objects from csv-parse
 * @param {Array<string>} headers - original CSV headers (context for the model)
 */
async function extractBatch(rows, headers) {
  const prompt = `${SYSTEM_INSTRUCTIONS}

ORIGINAL CSV HEADERS: ${JSON.stringify(headers)}

RAW ROWS (map each, same order):
${JSON.stringify(rows, null, 2)}
`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new Error("Gemini returned invalid JSON: " + err.message);
  }

  if (!parsed || !Array.isArray(parsed.records)) {
    throw new Error("Gemini response missing 'records' array");
  }

  return parsed.records;
}

module.exports = { extractBatch };