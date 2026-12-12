import {
  CalendarDays,
  ArrowRight,
  Clock,
  Repeat,
  RotateCcw,
  Check,
  Undo2,
  ChevronDown,
  Sunset,
  UserRound,
} from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Card } from "./ui/card";
import { Alert, AlertDescription } from "./ui/alert";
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

  const reset = () => {
    change(sample);
    setSynthetic(true);
  };
  const next = solution?.options[0];
  const zone = plan.people[0].zone;
  const start = shown?.time ?? plan.time;
  return (
    <>
      <header>
        <nav>
          <div className="brand">
            <Sunset size={26} /> Weekshift
          </div>
          {synthetic && (
            <Badge className="sample" variant="outline">
              Synthetic example
            </Badge>
          )}
          <Button
            variant="ghost"
            onClick={reset}
            aria-label="Reset sample"
            title="Reset sample"
          >
            <RotateCcw />
            <span>Reset sample</span>
          </Button>
          {shown && <Summary series={shown} key={shown.time} />}
        </nav>
      </header>
      <main>
        <div className="toolbar">
          <h1>Weekly meeting planner</h1>
          <Editor
            plan={plan}
            reset={reset}
            error={error}
            edit={(next) => {
              setSynthetic(false);
              change(next);
            }}
          />
        </div>
        <div className="metadata">
          <span>
            <CalendarDays />
            {new Date(plan.date + "T12:00Z").toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            })}
          </span>
          <span>
            <Clock />
            {start} {zone}
          </span>
          <span>
            <Repeat />
            {plan.weeks} weeks · {plan.duration} min
          </span>
          <span>
            <UserRound />
            {plan.people.length} people
          </span>
        </div>
        <div role="status" className="sr-only">
          {error ||
            (!shown
              ? "Calculating"
              : shown.affected +
                " meetings outside working hours at " +
                shown.time)}
        </div>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {!shown && !error && (
          <div className="hero">Checking all 96 start times…</div>
        )}
        {shown && original && solution && (
          <>
            <section
              className="hero"
              data-clear={!shown.affected}
              aria-label="Meeting summary"
            >
              <div className="week-strip" aria-label="Weekly availability">
                {shown.meetings.map((meeting, index) => (
                  <span
                    key={meeting.date}
                    data-conflict={meeting.affected}
                    aria-label={
                      "Week " +
                      (index + 1) +
                      (meeting.affected ? " outside hours" : " fits")
                    }
                    role="img"
                    title={
                      meeting.date +
                      (meeting.affected ? " · Outside hours" : " · Fits")
                    }
                  />
                ))}
              </div>
              {preview && (
                <b>
                  Preview · {preview.time} {zone}
                </b>
              )}
              <h2>
                <em>
                  {shown.affected} of {plan.weeks}
                </em>{" "}
                meetings outside working hours
              </h2>
              <p>{burden(shown)}</p>
              {shown.uncertain && (
                <p>Review work hours affected by a clock change.</p>
              )}
              <div className="actions">
                {previous && (
                  <Button onClick={() => change(previous)}>
                    <Undo2 />
                    Undo
                  </Button>
                )}
                {preview ? (
                  <>
                    <Button
                      onClick={() =>
                        change({ ...plan, time: preview.time }, plan)
                      }
                    >
                      <Check />
                      Apply {preview.time}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => setPreview(undefined)}
                    >
                      Cancel preview
                    </Button>
                  </>
                ) : next ? (
                  <>
                    <Button onClick={() => setPreview(next)}>
                      Preview {next.time}
                      <ArrowRight />
                    </Button>
                    <span>
                      {next.total === 0
                        ? "Fits everyone"
                        : next.total +
                          " remaining " +
                          (next.total === 1 ? "conflict" : "conflicts")}
                    </span>
                  </>
                ) : shown.total > 0 ? (
                  <b>
                    {solution.evaluated
                      ? "No better start time found."
                      : "Check the clock changes. Every start is uncertain."}
                  </b>
                ) : null}
              </div>
            </section>
            <Timeline key={start} series={shown} plan={plan} />
            <details className="options" open={!!preview}>
              <summary>
                <ChevronDown />
                Conflict details and alternatives{" "}
                <Badge variant="secondary">{solution.options.length}</Badge>
              </summary>
              <div className="scores">
                <Card className="original">
                  <b>Original · {zone}</b>
                  <Score series={original} />
                </Card>
                <div>
                  {solution.options.map((option) => (
                    <Card className="alternative" key={option.time}>
                      <Score series={option} />
                      <Button
                        variant="outline"
                        onClick={() => {
                          setPreview(option);
                          document.querySelector(".hero")?.scrollIntoView();
                        }}
                      >
                        Preview {option.time}
                      </Button>
                    </Card>
                  ))}
                </div>
              </div>
            </details>
          </>
        )}
        <footer>
          Refresh to clear changes. Copied text stays on your clipboard. Future
          times depend on your browser's time zone data.
          <br />
          <Notices />
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
