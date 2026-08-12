"use client";

import { useEffect, useMemo, useState } from "react";

type City = {
  id: string;
  city: string;
  country: string;
  zone: string;
  code: string;
  color: string;
};

type Person = {
  id: string;
  name: string;
  cityId: string;
  reason: string;
  notes: string;
};

type PersonDraft = Omit<Person, "id">;

const CITIES: City[] = [
  { id: "bengaluru", city: "Bengaluru", country: "India", zone: "Asia/Kolkata", code: "BLR", color: "#ff6b4a" },
  { id: "san-francisco", city: "San Francisco", country: "United States", zone: "America/Los_Angeles", code: "SFO", color: "#8e7dff" },
  { id: "new-york", city: "New York", country: "United States", zone: "America/New_York", code: "NYC", color: "#37b99a" },
  { id: "london", city: "London", country: "United Kingdom", zone: "Europe/London", code: "LON", color: "#f4ad3d" },
  { id: "chicago", city: "Chicago", country: "United States", zone: "America/Chicago", code: "CHI", color: "#e66bad" },
  { id: "toronto", city: "Toronto", country: "Canada", zone: "America/Toronto", code: "YYZ", color: "#3b8eea" },
  { id: "berlin", city: "Berlin", country: "Germany", zone: "Europe/Berlin", code: "BER", color: "#e67e50" },
  { id: "paris", city: "Paris", country: "France", zone: "Europe/Paris", code: "PAR", color: "#896edc" },
  { id: "dubai", city: "Dubai", country: "United Arab Emirates", zone: "Asia/Dubai", code: "DXB", color: "#d79b2d" },
  { id: "singapore", city: "Singapore", country: "Singapore", zone: "Asia/Singapore", code: "SIN", color: "#e45c68" },
  { id: "tokyo", city: "Tokyo", country: "Japan", zone: "Asia/Tokyo", code: "TYO", color: "#e75f80" },
  { id: "sydney", city: "Sydney", country: "Australia", zone: "Australia/Sydney", code: "SYD", color: "#2ca9ad" },
  { id: "auckland", city: "Auckland", country: "New Zealand", zone: "Pacific/Auckland", code: "AKL", color: "#4e92c9" },
  { id: "sao-paulo", city: "São Paulo", country: "Brazil", zone: "America/Sao_Paulo", code: "SAO", color: "#61a94e" },
  { id: "mexico-city", city: "Mexico City", country: "Mexico", zone: "America/Mexico_City", code: "MEX", color: "#d7783f" },
  { id: "johannesburg", city: "Johannesburg", country: "South Africa", zone: "Africa/Johannesburg", code: "JNB", color: "#b68c46" },
];

const DEFAULT_IDS = ["bengaluru", "san-francisco", "new-york", "london"];
const HOUR_STEPS = Array.from({ length: 12 }, (_, index) => index);
const EMPTY_PERSON: PersonDraft = { name: "", cityId: "", reason: "", notes: "" };
const DEMO_PEOPLE: Person[] = [
  { id: "demo-aisha", name: "Aisha Rahman", cityId: "london", reason: "Design partner for the Europe launch", notes: "Ask about the accessibility review and her Berlin trip." },
  { id: "demo-mateo", name: "Mateo Silva", cityId: "sao-paulo", reason: "Customer research collaborator", notes: "Follow up on the LATAM interview themes." },
  { id: "demo-claire", name: "Claire Morgan", cityId: "san-francisco", reason: "Product strategy and quarterly planning", notes: "Share the updated roadmap before the next catch-up." },
];

const SKIN_TONES = ["#754936", "#986148", "#bd7f5e", "#dda77f", "#efc5a2"];
const HAIR_TONES = ["#29231f", "#493126", "#6b4631", "#1f3132", "#8a542e"];
const OUTFIT_TONES = ["#ff765d", "#7769df", "#28a98e", "#df9c32", "#da6593"];

function nameHash(name: string) {
  return Array.from(name).reduce((total, character) => ((total << 5) - total + character.charCodeAt(0)) | 0, 7);
}

function Character({ name, hour }: { name: string; hour: number }) {
  const hash = Math.abs(nameHash(name));
  const night = hour < 6 || hour >= 21;
  const style = {
    "--skin": SKIN_TONES[hash % SKIN_TONES.length],
    "--hair": HAIR_TONES[(hash >> 2) % HAIR_TONES.length],
    "--outfit": OUTFIT_TONES[(hash >> 4) % OUTFIT_TONES.length],
  } as React.CSSProperties;

  return (
    <div className={`character character-${hash % 4} ${night ? "is-night" : ""}`} style={style} aria-label={`${name}'s assigned character`}>
      <span className="character-sky" aria-hidden="true">{night ? "☾" : "✦"}</span>
      <span className="character-hair-back" />
      <span className="character-neck" />
      <span className="character-body" />
      <span className="character-face">
        <i className="eye eye-left" /><i className="eye eye-right" /><i className="character-smile" />
        {hash % 3 === 0 && <i className="character-glasses" />}
      </span>
      <span className="character-hair-front" />
    </div>
  );
}

function partsAt(date: Date, zone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

function hourAt(date: Date, zone: string) {
  return Number(partsAt(date, zone).hour);
}

function daySerial(date: Date, zone: string) {
  const value = partsAt(date, zone);
  return Date.UTC(Number(value.year), Number(value.month) - 1, Number(value.day)) / 86400000;
}

function workingLabel(hour: number) {
  if (hour >= 9 && hour < 18) return "Working hours";
  if (hour >= 6 && hour < 9) return "Early morning";
  if (hour >= 18 && hour < 22) return "Evening";
  return "Offline hours";
}

function getOffset(date: Date, zone: string) {
  const value = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    timeZoneName: "shortOffset",
  }).formatToParts(date).find((part) => part.type === "timeZoneName")?.value;
  return value?.replace("GMT", "UTC") ?? "UTC";
}

function formatHour(hour: number, use24Hour: boolean) {
  if (use24Hour) return `${String(hour).padStart(2, "0")}:00`;
  const value = hour % 12 || 12;
  return `${value}${hour < 12 ? "a" : "p"}`;
}

export default function Home() {
  const [now, setNow] = useState(() => new Date(0));
  const [selectedIds, setSelectedIds] = useState(DEFAULT_IDS);
  const [use24Hour, setUse24Hour] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState<Person[]>(DEMO_PEOPLE);
  const [personFormOpen, setPersonFormOpen] = useState(false);
  const [editingPersonId, setEditingPersonId] = useState<string | null>(null);
  const [personDraft, setPersonDraft] = useState<PersonDraft>(EMPTY_PERSON);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    const saved = window.localStorage.getItem("worldly-cities");
    const savedFormat = window.localStorage.getItem("worldly-format");
    const savedPeople = window.localStorage.getItem("worldly-people");
    if (saved) {
      try {
        const values = JSON.parse(saved) as string[];
        if (Array.isArray(values) && values.length && values.every((id) => CITIES.some((city) => city.id === id))) {
          setSelectedIds(values.slice(0, 4));
        }
      } catch {
        // Keep sensible defaults if a saved preference is malformed.
      }
    }
    if (savedFormat === "24") setUse24Hour(true);
    if (savedPeople) {
      try {
        const values = JSON.parse(savedPeople) as Person[];
        if (Array.isArray(values)) setPeople(values.filter((person) => person.name && CITIES.some((city) => city.id === person.cityId)));
      } catch {
        // Keep the example people if saved data is malformed.
      }
    }
    setHydrated(true);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem("worldly-cities", JSON.stringify(selectedIds));
    window.localStorage.setItem("worldly-format", use24Hour ? "24" : "12");
    window.localStorage.setItem("worldly-people", JSON.stringify(people));
  }, [hydrated, selectedIds, use24Hour, people]);

  const selected = selectedIds.map((id) => CITIES.find((city) => city.id === id)!).filter(Boolean);
  const home = selected[0];
  const homeDay = home ? daySerial(now, home.zone) : 0;

  const filteredCities = useMemo(() => {
    const term = query.trim().toLowerCase();
    return CITIES.filter((city) => `${city.city} ${city.country} ${city.code}`.toLowerCase().includes(term));
  }, [query]);

  const bestWindow = useMemo(() => {
    let best = { date: now, score: -1 };
    for (let step = 1; step <= 48; step += 1) {
      const candidate = new Date(now.getTime() + step * 60 * 60 * 1000);
      const score = selected.reduce((total, city) => {
        const hour = hourAt(candidate, city.zone);
        return total + (hour >= 8 && hour < 18 ? 1 : 0);
      }, 0);
      if (score > best.score) best = { date: candidate, score };
      if (score === selected.length) break;
    }
    return best;
  }, [Math.floor(now.getTime() / 3600000), selectedIds.join("|")]);

  function addCity(id: string) {
    if (selectedIds.includes(id) || selectedIds.length >= 4) return;
    setSelectedIds((current) => [...current, id]);
    setQuery("");
    if (selectedIds.length === 3) setPickerOpen(false);
  }

  function removeCity(id: string) {
    if (selectedIds.length === 1) return;
    setSelectedIds((current) => current.filter((value) => value !== id));
  }

  function makeHome(id: string) {
    setSelectedIds((current) => [id, ...current.filter((value) => value !== id)]);
  }

  function openPersonForm(person?: Person) {
    if (person) {
      setEditingPersonId(person.id);
      setPersonDraft({ name: person.name, cityId: person.cityId, reason: person.reason, notes: person.notes });
    } else {
      setEditingPersonId(null);
      setPersonDraft(EMPTY_PERSON);
    }
    setPersonFormOpen(true);
  }

  function savePerson(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!personDraft.name.trim() || !personDraft.cityId) return;
    const cleanDraft = { ...personDraft, name: personDraft.name.trim(), reason: personDraft.reason.trim(), notes: personDraft.notes.trim() };
    if (editingPersonId) {
      setPeople((current) => current.map((person) => person.id === editingPersonId ? { ...person, ...cleanDraft } : person));
    } else {
      setPeople((current) => [...current, { id: `${Date.now()}-${nameHash(cleanDraft.name)}`, ...cleanDraft }]);
      if (!selectedIds.includes(cleanDraft.cityId) && selectedIds.length < 4) setSelectedIds((current) => [...current, cleanDraft.cityId]);
    }
    setPersonFormOpen(false);
    setEditingPersonId(null);
    setPersonDraft(EMPTY_PERSON);
  }

  function removePerson(id: string) {
    setPeople((current) => current.filter((person) => person.id !== id));
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Worldly home">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>worldly</span>
        </a>
        <div className="top-actions">
          <div className="format-switch" aria-label="Clock format">
            <button className={!use24Hour ? "active" : ""} onClick={() => setUse24Hour(false)}>12H</button>
            <button className={use24Hour ? "active" : ""} onClick={() => setUse24Hour(true)}>24H</button>
          </div>
          <button className="add-button" onClick={() => openPersonForm()} aria-expanded={personFormOpen}>
            <span aria-hidden="true">+</span> Add person
          </button>
        </div>
      </header>

      <section className="hero" id="top">
        <p className="eyebrow"><span /> People, places, perfectly timed</p>
        <h1>Remember the person.<br />Respect <em>their time.</em></h1>
        <p className="intro">Give every global connection a face, a local time, and the context you need for a more thoughtful next conversation.</p>
      </section>

      {personFormOpen && (
        <div className="person-dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setPersonFormOpen(false)}>
          <section className="person-dialog" role="dialog" aria-modal="true" aria-labelledby="person-dialog-title">
            <div className="picker-heading">
              <div>
                <p className="section-kicker">Your global circle</p>
                <h2 id="person-dialog-title">{editingPersonId ? "Update this person" : "Add someone memorable"}</h2>
              </div>
              <button className="close-button" onClick={() => setPersonFormOpen(false)} aria-label="Close person form">×</button>
            </div>
            <form className="person-form" onSubmit={savePerson}>
              <label className="form-field">
                <span>Their name <b>Required</b></span>
                <input autoFocus required value={personDraft.name} onChange={(event) => setPersonDraft((draft) => ({ ...draft, name: event.target.value }))} placeholder="e.g. Maya Chen" />
              </label>
              <label className="form-field">
                <span>Where are they? <b>Required</b></span>
                <select required value={personDraft.cityId} onChange={(event) => setPersonDraft((draft) => ({ ...draft, cityId: event.target.value }))}>
                  <option value="">Choose a location…</option>
                  {CITIES.map((city) => <option key={city.id} value={city.id}>{city.city}, {city.country}</option>)}
                </select>
              </label>
              <label className="form-field form-field-wide">
                <span>Why do you connect?</span>
                <input value={personDraft.reason} onChange={(event) => setPersonDraft((draft) => ({ ...draft, reason: event.target.value }))} placeholder="Project partner, customer, mentor…" />
              </label>
              <label className="form-field form-field-wide">
                <span>Remember for next time</span>
                <textarea rows={3} value={personDraft.notes} onChange={(event) => setPersonDraft((draft) => ({ ...draft, notes: event.target.value }))} placeholder="Ask about the launch, share the new proposal…" />
              </label>
              <div className="character-preview">
                <div className="character-preview-avatar">
                  <Character name={personDraft.name || "New friend"} hour={personDraft.cityId ? hourAt(now, CITIES.find((city) => city.id === personDraft.cityId)?.zone ?? "UTC") : 12} />
                </div>
                <p><strong>Your character is automatic</strong><span>It stays recognizable whenever you use the same name.</span></p>
              </div>
              <button className="save-person-button" type="submit">{editingPersonId ? "Save changes" : "Add to my circle"}<span>→</span></button>
            </form>
          </section>
        </div>
      )}

      <section className="people-section" aria-labelledby="people-heading">
        <div className="section-heading people-heading">
          <div>
            <p className="section-kicker">The people behind the clocks</p>
            <h2 id="people-heading">My global circle</h2>
          </div>
          <button className="text-button" onClick={() => openPersonForm()}><span>+</span> Add someone</button>
        </div>

        {people.length ? (
          <div className="people-grid">
            {people.map((person) => {
              const city = CITIES.find((item) => item.id === person.cityId)!;
              const hour = hourAt(now, city.zone);
              const time = new Intl.DateTimeFormat("en-US", { timeZone: city.zone, hour: "numeric", minute: "2-digit", hour12: !use24Hour }).format(now);
              const state = hour >= 9 && hour < 18 ? "available" : hour >= 6 && hour < 9 ? "early" : hour >= 18 && hour < 22 ? "evening" : "offline";
              return (
                <article className={`person-card person-${state}`} key={person.id} style={{ "--accent": city.color } as React.CSSProperties}>
                  <div className="person-visual">
                    <Character name={person.name} hour={hour} />
                    <div className="person-local-time"><span>{time}</span><small>{workingLabel(hour)}</small></div>
                  </div>
                  <div className="person-info">
                    <div className="person-title">
                      <div><p>{city.code} · {getOffset(now, city.zone)}</p><h3>{person.name}</h3><span>{city.city}, {city.country}</span></div>
                      <div className="person-actions">
                        <button onClick={() => openPersonForm(person)} aria-label={`Edit ${person.name}`}>Edit</button>
                        <button onClick={() => removePerson(person.id)} aria-label={`Remove ${person.name}`}>×</button>
                      </div>
                    </div>
                    {person.reason && <div className="memory-row"><small>WHY WE CONNECT</small><p>{person.reason}</p></div>}
                    {person.notes && <div className="memory-row note-row"><small>NEXT TIME</small><p>{person.notes}</p></div>}
                  </div>
                  <div className="person-state"><i /><span>{state === "available" ? "Good time to connect" : state === "early" ? "Their day is starting" : state === "evening" ? "Winding down" : "Let them rest"}</span></div>
                </article>
              );
            })}
          </div>
        ) : (
          <button className="people-empty" onClick={() => openPersonForm()}>
            <span className="empty-faces"><i /><i /><i /></span>
            <strong>Your circle is waiting</strong>
            <small>Add someone to see their local time and remember what matters.</small>
          </button>
        )}
        <p className="local-note">Saved privately on this device · no account required</p>
      </section>

      {pickerOpen && (
        <section className="picker" aria-label="Add a place">
          <div className="picker-heading">
            <div>
              <p className="section-kicker">Place library</p>
              <h2>Add another clock</h2>
            </div>
            <button className="close-button" onClick={() => setPickerOpen(false)} aria-label="Close place picker">×</button>
          </div>
          <label className="search-field">
            <span aria-hidden="true">⌕</span>
            <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search city, country or code…" />
          </label>
          <div className="city-options">
            {filteredCities.map((city) => {
              const isSelected = selectedIds.includes(city.id);
              return (
                <button key={city.id} onClick={() => addCity(city.id)} disabled={isSelected || selectedIds.length >= 4}>
                  <span className="city-option-code" style={{ background: city.color }}>{city.code}</span>
                  <span><strong>{city.city}</strong><small>{city.country}</small></span>
                  <b>{isSelected ? "Added" : "+"}</b>
                </button>
              );
            })}
          </div>
          <p className="picker-note">Choose up to 4 places · {selectedIds.length}/4 selected</p>
        </section>
      )}

      <section className="clock-section" aria-labelledby="clock-heading">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Live around the world</p>
            <h2 id="clock-heading">Right now</h2>
          </div>
          <div className="section-actions">
            <p>Updates every second <span className="live-dot" /></p>
            <button className="text-button compact" onClick={() => setPickerOpen((open) => !open)}>Manage places</button>
          </div>
        </div>

        <div className={`clock-grid count-${selected.length}`}>
          {selected.map((city, index) => {
            const time = new Intl.DateTimeFormat("en-US", {
              timeZone: city.zone,
              hour: "numeric",
              minute: "2-digit",
              second: "2-digit",
              hour12: !use24Hour,
            }).formatToParts(now);
            const getPart = (type: string) => time.find((part) => part.type === type)?.value;
            const hour = hourAt(now, city.zone);
            const dayDiff = daySerial(now, city.zone) - homeDay;
            const date = new Intl.DateTimeFormat("en-US", {
              timeZone: city.zone,
              weekday: "long",
              month: "short",
              day: "numeric",
            }).format(now);
            return (
              <article className="clock-card" key={city.id} style={{ "--accent": city.color } as React.CSSProperties}>
                <div className="card-accent" />
                <div className="card-topline">
                  <button className={`home-chip ${index === 0 ? "is-home" : ""}`} onClick={() => makeHome(city.id)} title={index === 0 ? "Your base city" : "Make this your base city"}>
                    {index === 0 ? "● Base" : "Set as base"}
                  </button>
                  <button className="remove-button" onClick={() => removeCity(city.id)} disabled={selected.length === 1} aria-label={`Remove ${city.city}`}>×</button>
                </div>
                <div className="place-line">
                  <div className="place-code">{city.code}</div>
                  <div><h3>{city.city}</h3><p>{city.country}</p></div>
                </div>
                <div className="time-row">
                  <span className="big-time">{getPart("hour")}:{getPart("minute")}</span>
                  <span className="time-detail"><b>{getPart("second")}</b>{!use24Hour && <small>{getPart("dayPeriod")}</small>}</span>
                </div>
                <p className="date-line">{date}<span>{dayDiff === 0 ? "Same day" : dayDiff > 0 ? `+${dayDiff} day` : `${dayDiff} day`}</span></p>
                <div className="card-footer">
                  <span className={`status-dot status-${workingLabel(hour).toLowerCase().replace(" ", "-")}`} />
                  <strong>{workingLabel(hour)}</strong>
                  <small>{getOffset(now, city.zone)}</small>
                </div>
              </article>
            );
          })}

          {selected.length < 4 && (
            <button className="empty-card" onClick={() => setPickerOpen(true)}>
              <span>+</span><strong>Add a place</strong><small>{4 - selected.length} clock{4 - selected.length === 1 ? "" : "s"} available</small>
            </button>
          )}
        </div>
      </section>

      <section className="overlap-section" aria-labelledby="overlap-heading">
        <div className="overlap-copy">
          <p className="section-kicker">The next 12 hours</p>
          <h2 id="overlap-heading">Find the overlap</h2>
          <p>Bright cells are inside local working hours. Every column represents the same moment across your team.</p>
          <div className="legend"><span><i className="work-swatch" /> Working</span><span><i className="off-swatch" /> Off hours</span></div>
        </div>

        <div className="timeline-card">
          <div className="timeline-scroll">
            <div className="timeline-header">
              <span>Place</span>
              {HOUR_STEPS.map((step) => <span key={step}>{step === 0 ? "NOW" : `+${step}H`}</span>)}
            </div>
            {selected.map((city) => (
              <div className="timeline-row" key={city.id}>
                <div className="timeline-place"><i style={{ background: city.color }} />{city.code}</div>
                {HOUR_STEPS.map((step) => {
                  const hour = hourAt(new Date(now.getTime() + step * 3600000), city.zone);
                  const working = hour >= 9 && hour < 18;
                  return <div className={`hour-cell ${working ? "working" : ""} ${step === 0 ? "current" : ""}`} key={step}>{formatHour(hour, use24Hour)}</div>;
                })}
              </div>
            ))}
          </div>
          <div className="best-window">
            <span className="spark" aria-hidden="true">✦</span>
            <div><small>BEST UPCOMING WINDOW</small><strong>{new Intl.DateTimeFormat("en-US", { timeZone: home?.zone, weekday: "short", hour: "numeric", minute: "2-digit", hour12: !use24Hour }).format(bestWindow.date)} in {home?.city}</strong></div>
            <p>{bestWindow.score} of {selected.length} in working hours</p>
          </div>
        </div>
      </section>

      <footer>
        <a className="brand footer-brand" href="#top"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span><span>worldly</span></a>
        <p>Made for teams who think beyond borders.</p>
        <p className="footer-time">{getOffset(now, Intl.DateTimeFormat().resolvedOptions().timeZone)} · Your local time</p>
      </footer>
    </main>
  );
}
