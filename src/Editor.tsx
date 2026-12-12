import { lazy, Suspense, useState } from "react";
import { SlidersHorizontal, CalendarDays, Plus } from "lucide-react";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogTrigger,
  DialogClose,
  DialogFooter,
} from "./ui/dialog";
import type { Plan, Person } from "./sample";
const Calendar = lazy(async () => ({
  default: (await import("./ui/calendar")).Calendar,
}));
const zones = Array.from(
  new Set(["UTC", "Asia/Kathmandu", ...Intl.supportedValuesOf("timeZone")]),
).sort();
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export function Editor({
  plan,
  edit,
  reset,
  error,
}: {
  plan: Plan;
  reset: () => void;
  error: string;
  edit: (plan: Plan) => void;
}) {
  const [calendar, setCalendar] = useState(false);
  function patch(fields: Partial<Plan>) {
    edit({ ...plan, ...fields });
  }
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <SlidersHorizontal />
          Edit schedule
        </Button>
      </DialogTrigger>
      <DialogContent className="editor sm:max-w-3xl">
        <DialogTitle>Edit schedule and people</DialogTitle>
        <DialogDescription>
          Changes update the planner as you type. Choose one daytime interval
          per person.
        </DialogDescription>
        <Button
          variant="ghost"
          className="justify-self-start"
          aria-expanded={calendar}
          onClick={() => setCalendar(!calendar)}
        >
          <CalendarDays />
          {calendar ? "Hide calendar" : "Pick from calendar"}
        </Button>
        {calendar && (
          <Suspense fallback={<p role="status">Loading calendar…</p>}>
            <Calendar
              className="mx-auto"
              mode="single"
              weekStartsOn={1}
              selected={
                plan.date ? new Date(plan.date + "T12:00:00") : undefined
              }
              defaultMonth={
                plan.date ? new Date(plan.date + "T12:00:00") : undefined
              }
              onSelect={(date) => {
                if (date) {
                  patch({
                    date: [
                      String(date.getFullYear()).padStart(4, "0"),
                      String(date.getMonth() + 1).padStart(2, "0"),
                      String(date.getDate()).padStart(2, "0"),
                    ].join("-"),
                  });
                  setCalendar(false);
                }
              }}
            />
          </Suspense>
        )}
        <div className="fields">
          <label>
            First date
            <Input
              type="date"
              value={plan.date}
              onChange={(e) => patch({ date: e.target.value })}
            />
          </label>
          <label>
            Organizer start
            <Input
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
            <Input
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
                  <Input
                    value={p.name}
                    onChange={(e) => update({ name: e.target.value })}
                  />
                </label>
                <label>
                  Time zone (IANA)
                  <Input
                    list="zones"
                    value={p.zone}
                    onChange={(e) => update({ zone: e.target.value })}
                  />
                </label>
                <label>
                  Opens
                  <Input
                    type="time"
                    value={p.open}
                    onChange={(e) => update({ open: e.target.value })}
                  />
                </label>
                <label>
                  Closes
                  <Input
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
        <Button
          variant="outline"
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
          <Plus />
          Add participant
        </Button>
        {error && <p role="alert">{error}</p>}
        <DialogFooter>
          <Button variant="ghost" onClick={reset}>
            Reset sample
          </Button>
          <DialogClose asChild>
            <Button>Done</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
