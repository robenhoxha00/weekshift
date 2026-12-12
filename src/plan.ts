import { Temporal as polyfill } from "@js-temporal/polyfill";
import type { Plan, Person } from "./sample";

// Keep the same scheduling rules in browsers that still need the polyfill.
const Temporal =
  (globalThis as { Temporal?: typeof polyfill }).Temporal ?? polyfill;
export const clock = (minute: number) =>
  String(Math.floor(minute / 60)).padStart(2, "0") +
  ":" +
  String(minute % 60).padStart(2, "0");
const minutes = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const valid = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
function validate(plan: Plan) {
  if (!/^\d{4}-\d\d-\d\d$/.test(plan.date)) throw Error("Enter a first date.");
  Temporal.PlainDate.from(plan.date);
  if (!valid(plan.time) || minutes(plan.time) % 15)
    throw Error("Choose a quarter-hour start.");
  if (
    plan.duration < 15 ||
    plan.duration > 120 ||
    plan.duration % 15 ||
    !Number.isInteger(plan.duration)
  )
    throw Error("Choose a duration in 15-minute steps.");
  if (!Number.isInteger(plan.weeks) || plan.weeks < 2 || plan.weeks > 26)
    throw Error("Enter 2 to 26 weeks.");
  if (plan.people.length < 2 || plan.people.length > 8)
    throw Error("Include 2 to 8 people.");
  if (
    new Set(plan.people.map((person) => person.id)).size !== plan.people.length
  )
    throw Error("Each participant needs a unique ID.");
  for (const [i, p] of plan.people.entries()) {
    const who = "Participant " + (i + 1);
    if (!p.name.trim()) throw Error(who + " needs a name.");
    if (
      !p.days.length ||
      p.days.some((day) => !Number.isInteger(day) || day < 1 || day > 7) ||
      !valid(p.open) ||
      !valid(p.close) ||
      p.open >= p.close
    )
      throw Error(
        who + " needs working days and an opening time before closing.",
      );
    try {
      if (!/^[a-z]/i.test(p.zone)) throw Error();
      Temporal.Instant.fromEpochMilliseconds(0).toZonedDateTimeISO(p.zone);
    } catch {
      throw Error(who + " needs a valid IANA zone.");
    }
  }
}
function resolve(date: polyfill.PlainDate, time: string, zone: string) {
  return date
    .toPlainDateTime(time)
    .toZonedDateTime(zone, { disambiguation: "reject" });
}
type Window = { open: number; close: number } | null;
function availability(
  p: Person,
  start: polyfill.ZonedDateTime,
  end: polyfill.ZonedDateTime,
  cache: Map<string, Window>,
) {
  const date = start.toPlainDate();
  if (!p.days.includes(date.dayOfWeek)) return "Day off";
  const key = p.id + "/" + date.toString();
  if (!cache.has(key)) {
    try {
      cache.set(key, {
        open: resolve(date, p.open, p.zone).epochMilliseconds,
        close: resolve(date, p.close, p.zone).epochMilliseconds,
      });
    } catch {
      cache.set(key, null);
    }
  }
  const hours = cache.get(key);
  if (!hours) return "Review work boundary";
  if (!date.equals(end.toPlainDate())) return "Crosses midnight";
  if (
    start.epochMilliseconds < hours.open ||
    end.epochMilliseconds > hours.close
  )
    return "Outside hours";
  return "";
}
class InvalidStart extends Error {}
function prepare(plan: Plan) {
  validate(plan);
  const first = Temporal.PlainDate.from(plan.date);
  return {
    dates: Array.from({ length: plan.weeks }, (_, week) =>
      first.add({ weeks: week }),
    ),
    cache: new Map<string, Window>(),
  };
}
export function series(plan: Plan) {
  return evaluate(plan, prepare(plan), true);
}
function evaluate(
  plan: Plan,
  { dates, cache }: ReturnType<typeof prepare>,
  details: boolean,
) {
  const counts = plan.people.map(() => 0);
  const previous: string[] = [];
  let uncertain = false;
  const meetings = dates.map((date, week) => {
    // Keep the organizer's wall clock fixed across changes in UTC offset.
    let instant: polyfill.Instant;
    try {
      instant = resolve(date, plan.time, plan.people[0].zone).toInstant();
    } catch {
      throw new InvalidStart(
        date.toString() + " · skipped or repeated start. Choose another time.",
      );
    }
    const finish = instant.add({ minutes: plan.duration });
    let affected = false;
    const locals = plan.people.flatMap((p, i) => {
      const start = instant.toZonedDateTimeISO(p.zone);
      const end = finish.toZonedDateTimeISO(p.zone);
      const reason = availability(p, start, end, cache);
      if (reason) {
        counts[i]++;
        affected = true;
      }
      if (reason === "Review work boundary") uncertain = true;
      if (!details) return [];
      const time = clock(start.hour * 60 + start.minute);
      const changed = week > 0 && previous[i] !== time;
      previous[i] = time;
      return {
        name: p.name,
        id: p.id,
        zone: p.zone,
        date: start.toPlainDate().toString(),
        endDate: end.toPlainDate().toString(),
        start: time,
        end: clock(end.hour * 60 + end.minute),
        offset: start.offset,
        endOffset: end.offset,
        reason,
        changed,
      };
    });
    return {
      date: date.toString(),
      locals,
      affected,
    };
  });
  return {
    meetings,
    counts,
    uncertain,
    time: plan.time,
    minute: minutes(plan.time),
    affected: meetings.filter((m) => m.affected).length,
    total: counts.reduce((a, b) => a + b, 0),
    worst: Math.max(...counts),
  };
}
type Score = { total: number; worst: number; minute: number };
export function rank(a: Score, b: Score, target: number) {
  return (
    a.total - b.total ||
    a.worst - b.worst ||
    Math.abs(a.minute - target) - Math.abs(b.minute - target) ||
    a.minute - b.minute
  );
}
export type Series = ReturnType<typeof series>;
export function solve(plan: Plan) {
  const context = prepare(plan);
  const original = evaluate(plan, context, true);
  const candidates: Score[] = [];
  let evaluated = 0;
  for (let minute = 0; minute < 1440; minute += 15) {
    try {
      const candidate =
        minute === original.minute
          ? original
          : evaluate({ ...plan, time: clock(minute) }, context, false);
      if (candidate.uncertain) continue;
      evaluated++;
      if (
        candidate.total < original.total ||
        (candidate.total === original.total && candidate.worst < original.worst)
      )
        candidates.push({
          minute,
          total: candidate.total,
          worst: candidate.worst,
        });
    } catch (error) {
      if (!(error instanceof InvalidStart)) throw error;
    }
  }
  candidates.sort((a, b) => rank(a, b, original.minute));
  const options = candidates
    .slice(0, 3)
    .map(({ minute }) =>
      evaluate({ ...plan, time: clock(minute) }, context, true),
    );
  return { original, options, evaluated };
}
export type Solution = ReturnType<typeof solve>;
