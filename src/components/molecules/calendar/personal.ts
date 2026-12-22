import { useEffect, useRef, useState } from "react";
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
export type Edit = {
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
  return (Object.keys(labels) as (keyof Share)[]).filter((key) =>
    key === "ovulation"
      ? layer.ovulation?.includes(day)
      : layer[key]?.some((p) => covers(p, day, today))
  );
}
export const shift = (day: string, n: number) =>
  moment.utc(day).add(n, "days").format("YYYY-MM-DD");

// Only the display preference is stored on this device. A new pairing starts hidden.
function key(view: View) {
  return "calendar-display:" + view.viewer + ":" + view.link;
}
function preference(view: View): Display {
  try {
    const mode = localStorage.getItem(key(view));
    if (mode === "partner" && view.partner) return mode;
    if (mode === "personal" && view.mine) return mode;
  } catch {}
  return "off";
}

export function usePersonalCalendar() {
  const [view, setView] = useState<View>();
  const [mode, setMode] = useState<Display>("off");
  const sequence = useRef(0);
  function display(data: View, value: Display) {
    setMode(value);
    try {
      localStorage.setItem(key(data), value);
    } catch {}
  }
  function saved(data: View, value: Display) {
    sequence.current++;
    setView(data);
    display(data, value);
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
      const data =
        result.status === 200 && result.data?.viewer ? result.data : undefined;
      setView(data);
      setMode(data ? preference(data) : "off");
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
  return { view, mode, display, saved };
}

// Only draw ranges supplied by the server for this viewer.
export function dayStyle(layer: Layer, today: string) {
  const days = new Map<string, string>();
  function fill(start: string, end: string, kind: string) {
    // Long ongoing records are handled by the interval check below.
    for (let d = start; d <= end; d = shift(d, 1)) days.set(d, kind);
  }
  for (const p of layer.fertile || [])
    fill(p.start, p.end || p.start, styles.window);
  for (const day of layer.ovulation || []) {
    days.set(day, styles.reference);
  }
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
        ([styles.window, styles.reference].includes(kind) &&
          [styles.window, styles.reference].includes(adjacent || ""))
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
