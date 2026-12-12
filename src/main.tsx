import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { sample, type Plan, type Person } from "./sample";
import type { Solution, Series } from "./plan";
import "./style.css";

const zones = Array.from(
  new Set(["UTC", "Asia/Kathmandu", ...Intl.supportedValuesOf("timeZone")]),
).sort();
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
function Editor({ plan, edit }: { plan: Plan; edit: (plan: Plan) => void }) {
  function patch(fields: Partial<Plan>) {
    edit({ ...plan, ...fields });
  }
  return (
    <details className="editor">
      <summary>Edit schedule and people · {plan.people.length}</summary>
      <div className="fields">
        <label>
          First date
          <input
            type="date"
            value={plan.date}
            onChange={(e) => patch({ date: e.target.value })}
          />
        </label>
        <label>
          Organizer start
          <input
            type="time"
            step={900}
            value={plan.time}
            onChange={(e) => patch({ time: e.target.value })}
          />
        </label>
        <label>
          Minutes
          <select
            value={plan.duration}
            onChange={(e) => patch({ duration: Number(e.target.value) })}
          >
            {Array.from({ length: 8 }, (_, i) => (
              <option key={i}>{15 * (i + 1)}</option>
            ))}
          </select>
        </label>
        <label>
          Weeks
          <input
            type="number"
            min={2}
            max={26}
            value={plan.weeks || ""}
            onChange={(e) => patch({ weeks: Number(e.target.value) })}
          />
        </label>
      </div>
      <datalist id="zones">
        {zones.map((zone) => (
          <option key={zone} value={zone} />
        ))}
      </datalist>
      {plan.people.map((p, index) => {
        const update = (changes: Partial<Person>) =>
          patch({
            people: plan.people.map((person) =>
              person.id === p.id ? { ...p, ...changes } : person,
            ),
          });
        return (
          <fieldset key={p.id}>
            <legend>
              {index ? "Participant " + (index + 1) : "Organizer"}
            </legend>
            <div className="fields">
              <label>
                Name
                <input
                  value={p.name}
                  onChange={(e) => update({ name: e.target.value })}
                />
              </label>
              <label>
                IANA zone
                <input
                  list="zones"
                  value={p.zone}
                  onChange={(e) => update({ zone: e.target.value })}
                />
              </label>
              <label>
                Opens
                <input
                  type="time"
                  value={p.open}
                  onChange={(e) => update({ open: e.target.value })}
                />
              </label>
              <label>
                Closes
                <input
                  type="time"
                  value={p.close}
                  onChange={(e) => update({ close: e.target.value })}
                />
              </label>
            </div>
            <div className="line">
              {days.map((day, i) => (
                <label key={day}>
                  <input
                    type="checkbox"
                    checked={p.days.includes(i + 1)}
                    onChange={(e) =>
                      update({
                        days: e.target.checked
                          ? [...p.days, i + 1]
                          : p.days.filter((d) => d !== i + 1),
                      })
                    }
                  />
                  {day}
                </label>
              ))}
              {index > 0 && plan.people.length > 2 && (
                <button
                  onClick={() =>
                    patch({
                      people: plan.people.filter(
                        (person) => person.id !== p.id,
                      ),
                    })
                  }
                >
                  Remove
                </button>
              )}
            </div>
          </fieldset>
        );
      })}
      <button
        disabled={plan.people.length >= 8}
        onClick={() =>
          patch({
            people: [
              ...plan.people,
              {
                id: Math.max(...plan.people.map((p) => p.id)) + 1,
                name: "",
                zone: "UTC",
                days: [1, 2, 3, 4, 5],
                open: "09:00",
                close: "17:00",
              },
            ],
          })
        }
      >
        Add participant
      </button>
      <p>
        One daytime interval per person. Overnight work windows are unsupported.
      </p>
    </details>
  );
}

type Local = Series["meetings"][number]["locals"][number];
function interval(l: Local) {
  return (
    l.date +
    " " +
    l.start +
    " UTC" +
    l.offset +
    " – " +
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
function Summary({ series }: { series: Series }) {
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
function Score({ series }: { series: Series }) {
  return (
    <div>
      <b>
        {series.time} · {series.affected} affected meetings
      </b>
      <p>
        {series.total} person conflicts · {series.worst} most for one person
      </p>
      {conflicts(series).map((line, i) => (
        <p key={i}>{line}</p>
      ))}
    </div>
  );
}
function Timeline({ series, plan }: { series: Series; plan: Plan }) {
  return (
    <section>
      <h2>Weekly timeline</h2>
      <div className="line">
        {plan.people.map((p) => (
          <span key={p.id}>
            <b>{p.name}</b> · {p.zone} · {p.open}–{p.close}
          </span>
        ))}
      </div>
      <div className="timeline">
        {series.meetings.map((m) => (
          <article className={m.affected ? "issue" : ""} key={m.date}>
            <b>
              {new Date(m.date + "T12:00Z").toLocaleDateString("en-GB", {
                timeZone: "UTC",
                month: "short",
                day: "numeric",
                weekday: "short",
              })}
            </b>
            {m.locals.map((l) => (
              <div key={l.id}>
                <small>
                  {l.name}
                  {l.date !== m.date ? " · " + l.date : ""}
                </small>
                <strong>
                  {l.start}–{l.end}
                </strong>
                <small>
                  UTC{l.offset}
                  {l.offset !== l.endOffset ? " → " + l.endOffset : ""}
                </small>
                {l.endDate !== l.date && <small>Ends {l.endDate}</small>}
                {l.changed && <small>Time changed</small>}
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
function App() {
  const [plan, setPlan] = useState(sample);
  const [previous, setPrevious] = useState<Plan>();
  const [solution, setSolution] = useState<Solution>();
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<Series>();
  const [synthetic, setSynthetic] = useState(true);
  useEffect(() => {
    let active = true;
    const worker = new Worker(new URL("./worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = ({ data }) => {
      if (active) {
        setSolution(data.solution);
        setError(data.error || "");
        worker.terminate();
      }
    };
    worker.onerror = () => {
      if (active) setError("Calculation failed. Reset to retry.");
    };
    const timer = setTimeout(() => worker.postMessage(plan), 150);
    return () => {
      active = false;
      clearTimeout(timer);
      worker.terminate();
    };
  }, [plan]);
  function change(next: Plan, undo?: Plan) {
    setSolution(undefined);
    setError("");
    setPreview(undefined);
    setPrevious(undo);
    setPlan({ ...next });
  }
  const original = solution?.original;
  const shown = preview ?? original;
  return (
    <>
      <header>
        <div className="wrap line">
          <strong>◷ Weekshift</strong>
          <button
            onClick={() => {
              change(sample);
              setSynthetic(true);
            }}
          >
            Reset sample
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="line">
          <h1>Weekly meeting planner</h1>
          {synthetic && <span>Synthetic example</span>}
        </div>
        <p>
          Every week from {plan.date} · {plan.time} {plan.people[0].zone} ·{" "}
          {plan.duration} minutes
        </p>
        <Editor
          plan={plan}
          edit={(next) => {
            setSynthetic(false);
            change(next);
          }}
        />
        <div role="status">
          {!solution && !error ? "Checking all 96 start times…" : ""}
        </div>
        {error && <p role="alert">{error}</p>}
        {shown && solution && original && (
          <>
            <section className="hero">
              <div role="status">
                {preview && (
                  <b>
                    Preview · {preview.time} {plan.people[0].zone}
                  </b>
                )}
                <h2>
                  {shown.affected} of {plan.weeks} meetings outside working
                  hours
                </h2>
                <p>
                  {shown.total} person conflicts · {shown.worst} most for one
                  person
                </p>
              </div>
              {shown.uncertain && (
                <p>
                  Review missing or repeated work boundaries. Uncertain
                  intervals count as conflicts.
                </p>
              )}
              <div className="line">
                {previous && (
                  <button onClick={() => change(previous)}>Undo</button>
                )}
                {preview ? (
                  <>
                    <button
                      onClick={() =>
                        change({ ...plan, time: preview.time }, plan)
                      }
                    >
                      Apply {preview.time}
                    </button>
                    <button onClick={() => setPreview(undefined)}>
                      Cancel preview
                    </button>
                  </>
                ) : solution.options[0] ? (
                  <button onClick={() => setPreview(solution.options[0])}>
                    Preview {solution.options[0].time} →
                  </button>
                ) : (
                  <b>
                    {solution.evaluated
                      ? shown.total === 0
                        ? "All meetings fit."
                        : "No improving time found."
                      : "No certain candidate. Review time-zone transitions."}
                  </b>
                )}
              </div>
            </section>
            <Timeline series={shown} plan={plan} />
            <details className="options" open={!!preview}>
              <summary>
                Conflict details and alternatives · {solution.options.length}
              </summary>
              <div className="pair">
                <div>
                  Original · {plan.people[0].zone}
                  <Score series={original} />
                </div>
                <div>
                  {solution.options.map((option) => (
                    <div className="alternative" key={option.time}>
                      <Score series={option} />
                      <button
                        onClick={() => {
                          setPreview(option);
                          document.querySelector(".hero")?.scrollIntoView();
                        }}
                      >
                        Preview {option.time}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </details>
            <Summary series={shown} key={shown.time} />
          </>
        )}
        <footer>
          Schedules stay in this tab. Refresh clears changes. Future offsets
          depend on your browser’s time-zone data.
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
