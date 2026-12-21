const test = require("node:test");
const assert = require("node:assert/strict");
const load = require("./loadModule.cjs");
const schedule = load("src/lib/telegramReportSchedule.ts");
const at = value => new Date(value);

test("delayed runs can send through the night and retain the previous report day", () => {
  assert.equal(schedule.isWithinReportWindow(at("2026-12-20T15:00:00Z")), true);
  assert.equal(schedule.isWithinReportWindow(at("2026-12-20T19:06:00Z")), true);
  assert.equal(schedule.isWithinReportWindow(at("2026-12-21T00:30:00Z")), false);
  assert.equal(schedule.reportDateKey(at("2026-12-20T19:06:00Z")), "2026-12-20");
  assert.equal(schedule.alreadySentToday(at("2026-12-20T19:06:00Z"), at("2026-12-20T21:00:00Z")), true);
  assert.equal(schedule.alreadySentToday(at("2026-12-20T15:00:00Z"), at("2026-12-21T15:00:00Z")), false);
});

test("weekly and monthly reports use the IST business day", () => {
  assert.equal(schedule.shouldSendReportToday("WEEKLY", at("2026-12-19T21:00:00Z")), true);
  assert.equal(schedule.shouldSendReportToday("WEEKLY", at("2026-12-20T15:00:00Z")), false);
  assert.equal(schedule.shouldSendReportToday("MONTHLY", at("2026-12-31T21:00:00Z")), true);
  assert.equal(schedule.shouldSendReportToday("MONTHLY", at("2027-01-01T15:00:00Z")), false);
});
