import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { sample, type Plan } from "./sample";
import type { Solution, Series } from "./plan";
import "./style.css";
import { Notices } from "./Notices";

import { Editor } from "./Editor";
import { Timeline, Summary, Score, burden } from "./Schedule";
function App() {
  const [plan, setPlan] = useState(sample);
  const [previous, setPrevious] = useState<Plan>();
  const [solution, setSolution] = useState<Solution>();
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<Series>();
  const [synthetic, setSynthetic] = useState(true);
  useEffect(() => {
    let active = true;
    let worker: Worker | undefined;
    const timer = setTimeout(() => {
      worker = new Worker(new URL("./worker.ts", import.meta.url), {
        type: "module",
      });
      worker.onmessage = ({
        data,
      }: MessageEvent<{ solution?: Solution; error?: string }>) => {
        if (active) {
          setSolution(data.solution);
          setError(data.error || "");
          worker?.terminate();
        }
      };
      worker.onerror = () => {
        if (active) setError("Calculation failed. Reset to retry.");
      };
      worker.postMessage(plan);
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
      worker?.terminate();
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
          <strong>Weekshift</strong>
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
                <p>{burden(shown)}</p>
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
                ) : shown.total > 0 ? (
                  <b>
                    {solution.evaluated
                      ? "No other time reduces these conflicts."
                      : "Every start has an uncertain time. Check the clock changes."}
                  </b>
                ) : null}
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
          Refresh to clear this schedule. Copied text stays on your clipboard.
          Future times depend on your browser's time zone data.
          <br />
          <Notices />
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
