const { validateRecord, ALLOWED_STATUS, ALLOWED_SOURCES } = require("../crmValidator");

describe("validateRecord", () => {
  test("accepts a record with valid email", () => {
    const { valid, record } = validateRecord({
      name: "John Doe",
      email: "john@example.com",
      crm_status: "GOOD_LEAD_FOLLOW_UP",
    });
    expect(valid).toBe(true);
    expect(record.email).toBe("john@example.com");
  });

  test("accepts a record with only a mobile number", () => {
    const { valid, record } = validateRecord({
      name: "Jane",
      mobile_without_country_code: "9876543210",
    });
    expect(valid).toBe(true);
    expect(record.mobile_without_country_code).toBe("9876543210");
  });

  test("rejects a record with neither email nor mobile", () => {
    const { valid, reason } = validateRecord({ name: "No Contact" });
    expect(valid).toBe(false);
    expect(reason).toMatch(/no email or mobile/i);
  });

  test("respects explicit _skip flag from the model", () => {
    const { valid, reason } = validateRecord({
      email: "a@b.com",
      _skip: true,
      _skip_reason: "Duplicate row",
    });
    expect(valid).toBe(false);
    expect(reason).toBe("Duplicate row");
  });

  test("strips an invalid crm_status into crm_note instead of crashing", () => {
    const { valid, record } = validateRecord({
      email: "a@b.com",
      crm_status: "SOMETHING_RANDOM",
    });
    expect(valid).toBe(true);
    expect(ALLOWED_STATUS).not.toContain(record.crm_status);
    expect(record.crm_status).toBe("");
    expect(record.crm_note).toMatch(/SOMETHING_RANDOM/);
  });

  test("clears an invalid data_source instead of keeping a bad enum value", () => {
    const { valid, record } = validateRecord({
      email: "a@b.com",
      data_source: "random_project_xyz",
    });
    expect(valid).toBe(true);
    expect(ALLOWED_SOURCES).not.toContain(record.data_source);
    expect(record.data_source).toBe("");
  });

  test("clears an unparseable created_at date but preserves it in crm_note", () => {
    const { valid, record } = validateRecord({
      email: "a@b.com",
      created_at: "not-a-real-date",
    });
    expect(valid).toBe(true);
    expect(record.created_at).toBe("");
    expect(record.crm_note).toMatch(/not-a-real-date/);
  });

  test("accepts a valid ISO date for created_at", () => {
    const { valid, record } = validateRecord({
      email: "a@b.com",
      created_at: "2026-05-13 14:20:48",
    });
    expect(valid).toBe(true);
    expect(record.created_at).toBe("2026-05-13 14:20:48");
  });

  test("flattens embedded newlines so CSV output stays valid", () => {
    const { record } = validateRecord({
      email: "a@b.com",
      crm_note: "line one\nline two",
    });
    expect(record.crm_note).toBe("line one\\nline two");
  });

  test("drops stray/unexpected keys the model might hallucinate", () => {
    const { record } = validateRecord({
      email: "a@b.com",
      some_random_field: "should not survive",
    });
    expect(record.some_random_field).toBeUndefined();
  });
});