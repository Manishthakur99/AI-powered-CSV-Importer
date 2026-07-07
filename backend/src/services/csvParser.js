const { parse } = require("csv-parse/sync");

/**
 * Parses a raw CSV buffer into an array of row objects.
 * Uses the first row as headers, whatever they're named.
 */
function parseCsvBuffer(buffer) {
  const records = parse(buffer, {
    columns: true,        // use header row as keys
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true, // tolerate ragged rows from messy exports
  });

  const headers = records.length > 0 ? Object.keys(records[0]) : [];
  return { headers, rows: records };
}

module.exports = { parseCsvBuffer };