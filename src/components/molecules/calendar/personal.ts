import { useEffect, useMemo, useRef, useState } from "react";
import api from "apis";
import moment from "moment";
import styles from "./personal.module.css";

export type Period = { start: string; end: string | null };
export type Share = {
  actual: boolean;
  periods: boolean;
  fertile: boolean;
  ovulation: boolean;
};
export type HistoryStats = {
  cycles: number;
  completed: number;
  interval: number;
  duration: number;
  shortest: number;
  longest: number;
  variable: boolean;
};
type DisplaySettings = Share & { enabled: boolean };
export type Edit = {
  display?: DisplaySettings | null;
  automatic?: { interval: boolean; duration: boolean };
  owner: number;
  revision: number;
  link: number;
  interval: number;
  duration: number;
  records: Period[];
  share: Share | null;
};
export type Layer = {
  actual?: Period[];
  periods?: Period[];
  fertile?: Period[];
  ovulation?: string[];
  startRange?: Period;
  ovulationRange?: Period;
  fertileRange?: Period;
};
export type View = {
  viewer: number;
  link?: number;
  today: string;
  history?: HistoryStats;
  mine?: Edit;
  personal?: Layer;
  partner?: Layer;
};
export type Display = "personal" | "partner" | "off";
export const covers = (p: Period, day: string, today: string) =>
  p.start <= day && day <= (p.end || today);
export const short = (day: string) => moment.utc(day).format("M월 D일");
export function range(p?: Period) {
  if (!p) return "—";
  if (!p.end) return short(p.start) + " – 진행 중";
  if (p.start === p.end) return short(p.start);
  const sameMonth = p.start.slice(0, 7) === p.end.slice(0, 7);
  return (
    short(p.start) +
    " – " +
    (sameMonth ? moment.utc(p.end).format("D일") : short(p.end))
  );
}
export const labels = {
  actual: "생리 기간",
  periods: "생리 예정일",
  fertile: "예상 가임기",
  ovulation: "예상 배란일",
};
export function sharedLabels(layer: Layer, day: string, today: string) {
  return (["actual", "periods"] as const).filter((key) =>
    layer[key]?.some((p) => covers(p, day, today))
  );
}
export const shift = (day: string, n: number) =>
  moment.utc(day).add(n, "days").format("YYYY-MM-DD");

// Device storage is used for receiver visibility and one-time owner migration only.
function key(view: View) {
  return "calendar-display:" + view.viewer + ":" + view.link;
}
export const dateFields = Object.keys(labels) as (keyof Share)[];
const allDates: Share = { actual: true, periods: true, fertile: true, ovulation: true };

type Preference = { mode: Display; options: Share };
const hidden: Preference = { mode: "off", options: allDates };

export function saveDisplay(mine: Edit, display: DisplaySettings) {
  const { owner, link, revision } = mine;
  return api.put<View>("/cycle/display", { owner, link, revision, display }, { timeout: 10000 });
}

function localMode(view: View) {
  try {
    return localStorage.getItem(key(view));
  } catch {
    return null;
  }
}

function preference(view: View): Preference {
  if (view.partner && localMode(view)?.split(":")[0] === "partner")
    return { mode: "partner", options: view.mine?.display ?? allDates };
  if (!view.mine?.display) return hidden;
  const { enabled, ...options } = view.mine.display;
  return { mode: enabled ? "personal" : "off", options };
}

function clearLegacy(view: View) {
  if (!view.mine?.display) return;
  const mode = localMode(view)?.split(":")[0];
  if (mode !== "personal" && mode !== "off") return;
  try {
    localStorage.removeItem(key(view));
  } catch {}
}

async function migrate(view: View): Promise<View | undefined> {
  const mine = view.mine;
  if (!mine || mine.display !== null) return view;
  const [mode, fields] = (localMode(view) ?? "").split(":");
  if (mode !== "personal" && mode !== "off") return view;
  const selected = fields?.split(",");
  const options = { ...allDates };
  if (selected) {
    for (const field of dateFields) options[field] = selected.includes(field);
  }
  const result = await saveDisplay(mine, { ...options, enabled: mode === "personal" });
  if (result.status === 200 && result.data?.mine?.display) return result.data;
  // A second device may have saved first. Never retry with a newer revision.
  if (result.status === 409) {
    const fresh = await api.get<View>("/cycle", { timeout: 10000 });
    return fresh.status === 200 ? fresh.data : undefined;
  }
  return view;
}

export function usePersonalCalendar() {
  const [view, setView] = useState<View>();
  const [{ mode, options }, setPreference] = useState<Preference>(hidden);
  const sequence = useRef(0);
  const layer = useMemo(() => {
    if (mode === "partner") return view?.partner;
    if (mode !== "personal" || !view?.personal) return;
    const visible = { ...view.personal };
    for (const field of dateFields) if (!options[field]) delete visible[field];
    if (!options.periods) delete visible.startRange;
    if (!options.fertile) delete visible.fertileRange;
    if (!options.ovulation) delete visible.ovulationRange;
    return visible;
  }, [view, mode, options]);

  function display(data: View, value: Display) {
    setPreference({ mode: value, options });
    try {
      if (value === "partner") localStorage.setItem(key(data), "partner");
      else localStorage.removeItem(key(data));
    } catch {}
  }
  function saved(data: View) {
    sequence.current++;
    clearLegacy(data);
    setView(data);
    setPreference(preference(data));
  }
  useEffect(() => {
    let live = true;
    async function load() {
      const ticket = ++sequence.current;
      if (document.hidden) {
        setView(undefined);
        return;
      }
      const result = await api.get<View>("/cycle", { timeout: 10000 });
      if (!live || ticket !== sequence.current) return;
      const data = result.status === 200 && result.data?.viewer
        ? await migrate(result.data)
        : undefined;
      if (!live || ticket !== sequence.current) return;
      if (data) clearLegacy(data);
      setView(data);
      setPreference(data ? preference(data) : hidden);
    }
    void load();
    const timer = setInterval(load, 30000);
    document.addEventListener("visibilitychange", load);
    window.addEventListener("storage", load);
    return () => {
      live = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener("storage", load);
    };
  }, []);
  return { view, mode, options, layer, display, saved };
}

// Only draw ranges supplied by the server for this viewer.
export function dayStyle(layer: Layer, today: string) {
  const days = new Map<string, string>();
  function fill(start: string, end: string, kind: string) {
    // Long ongoing records are handled by the interval check below.
    for (let d = start; d <= end; d = shift(d, 1)) days.set(d, kind);
  }
  function windowBand(period: Period | undefined, kind: string) {
    if (period?.end) fill(period.start, period.end, kind);
  }
  windowBand(layer.fertileRange, styles.window);
  windowBand(layer.ovulationRange, styles.ovulationRange);
  for (const p of layer.fertile || [])
    fill(p.start, p.end || p.start, styles.window);
  for (const day of layer.ovulation || []) {
    days.set(day, styles.reference);
  }
  windowBand(layer.startRange, styles.startRange);
  for (const p of layer.periods || [])
    fill(p.start, p.end || p.start, styles.planned);
  return (date: Date) => {
    const day = moment(date).format("YYYY-MM-DD");
    const actual = layer.actual?.find((p) => covers(p, day, today));
    const kind = actual ? styles.recorded : days.get(day);
    if (!kind) return "";
    const same = (offset: number) => {
      const neighbor = shift(day, offset);
      if (actual) return covers(actual, neighbor, today);
      const adjacent = days.get(neighbor);
      return (
        adjacent === kind ||
        ([styles.window, styles.reference, styles.ovulationRange].includes(kind) &&
          [styles.window, styles.reference, styles.ovulationRange].includes(adjacent || ""))
      );
    };
    return [
      styles.band,
      kind,
      !same(-1) && styles.start,
      !same(1) && styles.end,
    ]
      .filter(Boolean)
      .join(" ");
  };
}
