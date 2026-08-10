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
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    const saved = window.localStorage.getItem("worldly-cities");
    const savedFormat = window.localStorage.getItem("worldly-format");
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
    setHydrated(true);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem("worldly-cities", JSON.stringify(selectedIds));
    window.localStorage.setItem("worldly-format", use24Hour ? "24" : "12");
  }, [hydrated, selectedIds, use24Hour]);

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
          <button className="add-button" onClick={() => setPickerOpen((open) => !open)} aria-expanded={pickerOpen}>
            <span aria-hidden="true">+</span> Add place
          </button>
        </div>
      </header>

      <section className="hero" id="top">
        <p className="eyebrow"><span /> Your team, in sync</p>
        <h1>Time zones, without<br />the <em>mental math.</em></h1>
        <p className="intro">A calm view of everyone’s day—so you can choose better moments to meet, message, and make progress together.</p>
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
          <p>Updates every second <span className="live-dot" /></p>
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
