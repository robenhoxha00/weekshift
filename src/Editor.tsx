import type { Plan, Person } from "./sample";
const zones = Array.from(
  new Set(["UTC", "Asia/Kathmandu", ...Intl.supportedValuesOf("timeZone")]),
).sort();
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export function Editor({
  plan,
  edit,
}: {
  plan: Plan;
  edit: (plan: Plan) => void;
}) {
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
                Time zone (IANA)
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
      <p>Choose one work period per person. It must end on the same day.</p>
    </details>
  );
}
