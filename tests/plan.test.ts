import { expect, it } from "vitest";
import { sample } from "../src/sample";
import { solve, series, rank } from "../src/plan";

const [alex, sam] = sample.people;
it("identifies the three affected weeks and the nearest complete fix", () => {
  const { original, options } = solve(sample);
  expect(original.meetings.map((m) => m.locals[1].start)).toEqual([
    "09:00",
    "10:00",
    "10:00",
    "10:00",
    "09:00",
  ]);
  expect(original).toMatchObject({ affected: 3, total: 3, worst: 3 });
  expect(options[0]).toMatchObject({ time: "13:30", total: 0 });
  expect(options[0].meetings.map((m) => m.locals[1].start)).toEqual([
    "08:30",
    "09:30",
    "09:30",
    "09:30",
    "08:30",
  ]);
});
it.each([
  ["2026-03-08", "02:30"],
  ["2026-11-01", "01:30"],
])("rejects %s %s", (date, time) => {
  expect(() => series({ ...sample, date, time, people: [sam, alex] })).toThrow(
    date,
  );
});
it("supports fractional offsets and date rollover", () => {
  const utc = { ...alex, zone: "UTC" };
  expect(
    series({
      ...sample,
      time: "12:00",
      people: [utc, { ...sam, zone: "Asia/Kathmandu" }],
    }).meetings[0].locals[1].start,
  ).toBe("17:45");
  expect(
    series({
      ...sample,
      people: [
        { ...alex, zone: "Pacific/Auckland" },
        { ...sam, zone: "America/Los_Angeles" },
      ],
    }).meetings[0].locals[1].date,
  ).toBe("2026-03-01");
});
it("counts people separately even with duplicate names and disjoint weekdays", () => {
  const result = solve({
    ...sample,
    people: [alex, { ...alex, id: 2, days: [2] }],
  });
  expect(result.original.total).toBe(5);
  expect(result.options).toHaveLength(0);
});
it("rejects a local midnight crossing and flags skipped work boundaries", () => {
  expect(
    series({ ...sample, time: "23:45" }).meetings[0].locals[0].endDate,
  ).toBe("2026-03-03");
  const plan = {
    ...sample,
    date: "2026-03-08",
    people: [alex, { ...sam, days: [7], open: "02:30" }],
  };
  expect(solve(plan).original.uncertain).toBe(true);
});
it("breaks ties by worst burden, absolute distance and earlier start", () => {
  expect(
    rank(
      { total: 3, worst: 1, minute: 600 },
      { total: 3, worst: 2, minute: 700 },
      700,
    ),
  ).toBeLessThan(0);
  expect(
    rank(
      { total: 1, worst: 1, minute: 585 },
      { total: 1, worst: 1, minute: 615 },
      600,
    ),
  ).toBeLessThan(0);
  expect(
    rank(
      { total: 0, worst: 0, minute: 1425 },
      { total: 0, worst: 0, minute: 60 },
      0,
    ),
  ).toBeGreaterThan(0);
});
it("scores all 26 weeks for eight people", () => {
  const people = [
    "Europe/London",
    "America/New_York",
    "Asia/Kathmandu",
    "Australia/Adelaide",
    "Asia/Tokyo",
    "UTC",
    "Pacific/Auckland",
    "America/Los_Angeles",
  ].map((zone, id) => ({ ...alex, id, zone }));
  const start = performance.now();
  expect(
    solve({ ...sample, people, weeks: 26 }).original.meetings,
  ).toHaveLength(26);
  console.log(
    "26 weeks × 8 participants in ms",
    Math.round(performance.now() - start),
  );
}, 60000);
it("rejects invalid schedules before ranking", () => {
  for (const invalid of [
    { time: "12:01" },
    { weeks: 27 },
    { duration: 14 },
    { people: [alex] },
    { people: [alex, { ...sam, zone: "Mars/Nowhere" }] },
    { people: [alex, { ...sam, days: [] }] },
    { people: [alex, { ...sam, close: "07:00" }] },
  ]) {
    expect(() => series({ ...sample, ...invalid })).toThrow();
  }
});
it("accepts exactly closing and rejects a minute past it", () => {
  const plan = { ...sample, time: "13:30" };
  expect(series(plan).total).toBe(0);
  expect(
    series({ ...plan, people: [alex, { ...sam, close: "09:59" }] }).total,
  ).toBe(3);
});
it("excludes skipped candidates and marks a repeated opening for review", () => {
  const plan = { ...sample, date: "2026-03-08", people: [sam, alex], weeks: 2 };
  expect(solve(plan).evaluated).toBe(92);
  const fall = {
    ...sample,
    date: "2026-11-01",
    people: [alex, { ...sam, days: [7], open: "01:30" }],
  };
  expect(series(fall).meetings[0].locals[1].reason).toBe(
    "Review work boundary",
  );
});
it("keeps the same ranked times when native Temporal is unavailable", async () => {
  const expected = solve(sample);
  const { vi } = await import("vitest");
  vi.stubGlobal("Temporal", undefined);
  try {
    vi.resetModules();
    const fallback = await import("../src/plan");
    expect(fallback.solve(sample)).toEqual(expected);
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
});
it("rejects repeated internal IDs even when names differ", () => {
  expect(() =>
    solve({ ...sample, people: [alex, { ...sam, id: alex.id }] }),
  ).toThrow(/unique ID/);
});
