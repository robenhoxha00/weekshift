export const sample = {
  date: "2026-03-02",
  time: "14:00",
  duration: 30,
  weeks: 5,
  people: [
    {
      id: 1,
      name: "Alex",
      zone: "Europe/London",
      days: [1],
      open: "09:00",
      close: "17:00",
    },
    {
      id: 2,
      name: "Sam",
      zone: "America/New_York",
      days: [1],
      open: "08:00",
      close: "10:00",
    },
  ],
};
export type Plan = typeof sample;
export type Person = Plan["people"][number];
