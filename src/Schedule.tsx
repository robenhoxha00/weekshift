import { useState } from "react";
import type { Plan } from "./sample";
import type { Series } from "./plan";

export function burden(series: Series) {
  if (!series.total) return "Everyone can attend during work hours.";
  const affected = series.meetings[0].locals.filter(
    (_, index) => series.counts[index] > 0,
  );
  if (affected.length === 1)
    return (
      affected[0].name +
      " has " +
      series.total +
      (series.total === 1 ? " conflict." : " conflicts.")
    );
  return (
    series.total +
    " conflicts across " +
    affected.length +
    " people. The most for one person is " +
    series.worst +
    "."
  );
}
const formatDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  weekday: "short",
});
type Local = Series["meetings"][number]["locals"][number];
function interval(l: Local) {
  return (
    l.date +
    " " +
    l.start +
    " UTC" +
    l.offset +
    " to " +
    (l.date !== l.endDate ? l.endDate + " " : "") +
    l.end +
    " UTC" +
    l.endOffset
  );
}
function conflicts(s: Series) {
  return s.meetings.flatMap((m) =>
    m.locals
      .filter((l) => l.reason)
      .map(
        (l) => l.name + " (" + l.zone + ") · " + interval(l) + " · " + l.reason,
      ),
  );
}
export function Summary({ series }: { series: Series }) {
  const [message, setMessage] = useState("");
  const text = [
    "Weekly meeting · " +
      series.affected +
      " affected meetings · " +
      series.total +
      " person conflicts",
    ...series.meetings.map((m) =>
      m.locals
        .map(
          (l) =>
            l.name +
            " · " +
            interval(l) +
            " · " +
            l.zone +
            " · " +
            (l.reason || "Fits"),
        )
        .join("\n"),
    ),
  ].join("\n\n");
  return (
    <section>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setMessage("Summary copied.");
          } catch {
            setMessage("Select the summary below and copy it manually.");
          }
        }}
      >
        Copy summary
      </button>
      <span role="status"> {message}</span>
      {message && (
        <textarea
          aria-label="Meeting summary"
          readOnly
          value={text}
          onFocus={(e) => e.target.select()}
        />
      )}
    </section>
  );
}
export function Score({ series }: { series: Series }) {
  return (
    <div>
      <b>
        {series.time} · {series.affected} affected meetings
      </b>
      <p>{burden(series)}</p>
      {conflicts(series).map((line, i) => (
        <p key={i}>{line}</p>
      ))}
    </div>
  );
}
export function Timeline({ series, plan }: { series: Series; plan: Plan }) {
  return (
    <section>
      <h2>Weekly timeline</h2>
      <div className="line">
        {plan.people.map((p) => (
          <span key={p.id}>
            <b>{p.name}</b> · {p.zone} · {p.open} to {p.close}
          </span>
        ))}
      </div>
      <div className="timeline">
        {series.meetings.map((m) => (
          <article
            className={m.affected ? "issue" : ""}
            key={m.date}
            style={{ gridRow: "span " + (m.locals.length + 2) }}
          >
            <b>{formatDate.format(new Date(m.date + "T12:00Z"))}</b>
            {m.locals.map((l) => (
              <div key={l.id}>
                <small>
                  {l.name}
                  {l.date !== m.date ? " · " + l.date : ""}
                </small>
                <strong>
                  {l.start} to {l.end}
                </strong>
                <small>
                  UTC{l.offset}
                  {l.offset !== l.endOffset ? " → " + l.endOffset : ""}
                </small>
                {l.endDate !== l.date && <small>Ends {l.endDate}</small>}
                {l.changed && (
                  <small className="shift">Start time changed</small>
                )}
                {l.reason && <b>{l.reason}</b>}
              </div>
            ))}
            {!m.affected && <b>✓ Fits</b>}
          </article>
        ))}
      </div>
    </section>
  );
}
