import {
  Copy,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ClockAlert,
  ArrowRightLeft,
} from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "./ui/table";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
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
    <Dialog>
      <DialogTrigger asChild>
        <Button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setMessage("Summary copied.");
            } catch {
              setMessage("Select the summary below and copy it manually.");
            }
          }}
        >
          <Copy />
          Copy summary
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Meeting summary</DialogTitle>
        <DialogDescription>
          Local dates, times and time zones for this series.
        </DialogDescription>
        <span role="status"> {message}</span>

        <textarea
          aria-label="Meeting summary"
          readOnly
          value={text}
          onFocus={(e) => e.target.select()}
        />
      </DialogContent>
    </Dialog>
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

function LocalTime({ local }: { local: Local }) {
  return (
    <div className={local.reason ? "slot conflict" : "slot"}>
      {local.changed && (
        <span className="changed">
          <ArrowRightLeft size={13} />
          Time changed
        </span>
      )}
      <strong>
        {local.start} – {local.end}
      </strong>
      <small>
        UTC{local.offset}
        {local.offset !== local.endOffset && " → " + local.endOffset}
      </small>
      {local.date !== local.endDate && <small>Ends {local.endDate}</small>}
      {local.reason && <small>{local.reason}</small>}
    </div>
  );
}
export function Timeline({ series, plan }: { series: Series; plan: Plan }) {
  const [page, setPage] = useState(0);
  const weeks = series.meetings.slice(page * 5, page * 5 + 5);
  return (
    <section>
      <div className="toolbar timeline-heading">
        <h2>Weekly timeline</h2>
        <div className="legend">
          <span>
            <CheckCircle2 />
            Fits
          </span>
          <span>
            <ClockAlert />
            Outside hours
          </span>
        </div>
        {series.meetings.length > 5 && (
          <div className="pager">
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Previous weeks"
              disabled={!page}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft />
            </Button>
            {page + 1} / {Math.ceil(series.meetings.length / 5)}
            <Button
              size="icon-sm"
              variant="outline"
              aria-label="Next weeks"
              disabled={(page + 1) * 5 >= series.meetings.length}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        )}
      </div>
      <Card className="matrix">
        <Table aria-label="Local times by participant and meeting date">
          <TableHeader>
            <TableRow>
              <TableHead>Participant</TableHead>
              {weeks.map((m) => (
                <TableHead key={m.date}>
                  {formatDate.format(new Date(m.date + "T12:00Z"))}
                  {m.affected ? (
                    <ClockAlert className="late" />
                  ) : (
                    <CheckCircle2 />
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {plan.people.map((p, i) => (
              <TableRow key={p.id}>
                <TableHead scope="row">
                  <div className="person">
                    <span>{p.name.trim()[0]}</span>
                    <div>
                      <b>{p.name}</b>
                      <small>{p.zone.replaceAll("_", " ")}</small>
                      <small>
                        {p.open} to {p.close}
                      </small>
                    </div>
                  </div>
                </TableHead>
                {weeks.map((m) => (
                  <TableCell key={m.date}>
                    <div className="mobile-date">
                      {formatDate.format(new Date(m.date + "T12:00Z"))}
                    </div>
                    {m.date !== m.locals[i].date && (
                      <small>{m.locals[i].date}</small>
                    )}
                    <LocalTime local={m.locals[i]} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </section>
  );
}
