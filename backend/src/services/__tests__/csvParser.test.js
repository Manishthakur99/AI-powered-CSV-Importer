const { parseCsvBuffer } = require("../csvParser");

describe("parseCsvBuffer", () => {
  test("parses headers and rows from a well-formed CSV", () => {
    const csv = "Name,Email\nJohn,john@example.com\nJane,jane@example.com";
    const { headers, rows } = parseCsvBuffer(Buffer.from(csv));

    expect(headers).toEqual(["Name", "Email"]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({ Name: "John", Email: "john@example.com" });
  });

  test("tolerates ragged rows without throwing", () => {
    const csv = "Name,Email,Phone\nJohn,john@example.com,123,extra-column-value";
    expect(() => parseCsvBuffer(Buffer.from(csv))).not.toThrow();
  });

  test("returns empty headers/rows for an empty file", () => {
    const { headers, rows } = parseCsvBuffer(Buffer.from(""));
    expect(headers).toEqual([]);
    expect(rows).toEqual([]);
  });
});