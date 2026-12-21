import { useEffect, useRef, useState } from "react";
import api from "apis";
import { IoWaterOutline } from "react-icons/io5";
import styles from "./cycle.module.css";

type Period = { start: string; end: string | null };
type Share = { actual: boolean; periods: boolean; ovulation: boolean };
type Edit = {
  owner: number;
  records: Period[];
  interval: number;
  duration: number;
  share: Share | null;
  link: number | null;
  revision: number;
};
type Layer = { actual?: Period[]; periods?: Period[]; ovulation?: string[] };
type View = { mine: Edit; personal: Layer; partner?: Layer; today: string };
type Mode = "personal" | "partner" | "off";
const labels = {
  actual: "실제 기록",
  periods: "생리 예정 기간",
  ovulation: "예상 배란일",
};
const format = (day: string) => day.slice(5).replace("-", ".");
const range = (p: Period) =>
  format(p.start) + " ~ " + (p.end ? format(p.end) : "진행 중");
const includes = (p: Period, day: string, today: string) =>
  p.start <= day && day <= (p.end || today);

export function useCycle(day: string) {
  const [data, setData] = useState<View>();
  const [mode, setMode] = useState<Mode>("off");
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!open && mode === "off") {
      setData(undefined);
      setFailed(false);
      return;
    }
    let version = 0;
    async function load() {
      const ticket = ++version;
      if (document.hidden) {
        setData(undefined);
        return;
      }
      const res = await api.get<View>("/cycle");
      if (ticket !== version) return;
      const valid = res.status === 200 && !!res.data?.mine;
      setData(valid ? res.data : undefined);
      setFailed(!valid);
    }
    void load();
    const timer = setInterval(load, 30000);
    document.addEventListener("visibilitychange", load);
    return () => {
      version++;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [open, mode]);
  const layer = mode === "off" ? undefined : data?.[mode];
  function mark(date: string) {
    if (!layer || !data) return null;
    const actual = layer.actual?.find((p) => includes(p, date, data.today));
    const forecast = layer.periods?.find((p) => includes(p, date, data.today));
    const ovulation = layer.ovulation?.includes(date);
    const p = actual || forecast;
    return (
      <>
        {p && (
          <span
            aria-label={actual ? labels.actual : labels.periods}
            className={actual ? styles.actual : styles.forecast}
            style={{
              left: date === p.start ? "12%" : 0,
              right: date === (p.end || data.today) ? "12%" : 0,
            }}
          />
        )}
        {ovulation && (
          <span aria-label={labels.ovulation} className={styles.egg}>
            ◇
          </span>
        )}
      </>
    );
  }
  const actual = layer?.actual?.find((p) => includes(p, day, data!.today));
  const forecast = layer?.periods?.find((p) => includes(p, day, data!.today));
  const next = layer?.periods?.find((p) => p.start > day);
  const edit = () => setOpen(true);
  const button = (
    <button
      type="button"
      onClick={edit}
      className="flex items-center gap-1 text-sm font-semibold text-[#006bff]"
    >
      <IoWaterOutline />
      {mode === "partner"
        ? "공유된 주기"
        : mode === "off"
        ? "주기 표시"
        : "내 주기"}
    </button>
  );
  const detail = layer && (
    <section className={styles.detail}>
      {(actual || forecast) && (
        <button onClick={edit}>
          <i className={actual ? styles.actual : styles.forecast} />
          <span>
            {mode === "partner" ? "파트너의 " : ""}
            {actual ? (actual.end ? "실제 기록" : "생리 중") : "생리 예정 기간"}
            <small>{range((actual || forecast)!)}</small>
          </span>
          {actual && mode === "personal" && (
            <small>{data?.mine.share?.actual ? "공유 중" : "나만 보기"}</small>
          )}
        </button>
      )}
      {layer.ovulation?.includes(day) && <p>◇ 예상 배란일</p>}
      {next && (
        <p>
          다음 예정 기간　<strong>{range(next)}</strong>
        </p>
      )}
    </section>
  );
  return {
    marker: mark,
    button,
    detail,
    dialog: open && (
      <Sheet
        key={
          data
            ? [data.mine.owner, data.mine.link, data.mine.revision].join("-")
            : "loading"
        }
        {...{ data, day, mode, failed }}
        close={() => setOpen(false)}
        choose={(m) => {
          setMode(m);
          setOpen(false);
        }}
        saved={(v) => {
          setData(v);
          setMode("personal");
          setOpen(false);
        }}
      />
    ),
  };
}

function Sheet({
  data,
  day,
  mode,
  failed,
  close,
  choose,
  saved,
}: {
  data?: View;
  day: string;
  mode: Mode;
  failed: boolean;
  close: () => void;
  choose: (mode: Mode) => void;
  saved: (v: View) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} className={styles.sheet}>
      <header>
        <b>달력 주기 표시</b>
        <button onClick={close}>닫기</button>
      </header>
      <nav>
        {(["off", "personal", "partner"] as const).map((m, i) => (
          <button
            key={m}
            aria-pressed={mode === m}
            disabled={m === "partner" && !data?.partner}
            onClick={() => choose(m)}
          >
            {["끄기", "내 주기", "공유된 주기"][i]}
          </button>
        ))}
      </nav>
      <p>
        <i className={styles.actual} /> 실제 기록　
        <i className={styles.forecast} /> 예정 기간　
        <span style={{ color: "#8853cb" }}>◇</span> 예상 배란일
      </p>
      <p>
        예상 배란일은 다음 생리 예정일 14일 전으로 추정해요. 실제와 다를 수 있어
        피임 기준으로 사용할 수 없어요.
      </p>
      {data ? (
        <Editor {...{ data, day, saved }} />
      ) : (
        <p>
          {failed
            ? "주기 정보를 불러오지 못했어요. 닫고 다시 시도해 주세요."
            : "불러오는 중…"}
        </p>
      )}
    </dialog>
  );
}

function Editor({
  data,
  day,
  saved,
}: {
  data: View;
  day: string;
  saved: (v: View) => void;
}) {
  const { mine, today } = data;
  const initial = mine.records.find((p) => includes(p, day, today));
  const [selected, setSelected] = useState(initial?.start || "");
  const [start, setStart] = useState(initial?.start || "");
  const [end, setEnd] = useState(initial?.end || "");
  const [share, setShare] = useState(mine.share);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ongoing = mine.records.find((p) => !p.end);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const interval = Number(form.get("interval")),
          duration = Number(form.get("duration"));
        if (duration >= interval)
          return setError("지속 기간은 주기보다 짧아야 해요.");
        if (share && !Object.values(share).some(Boolean))
          return setError("공유할 항목을 선택해 주세요.");
        if (!start && (end || selected))
          return setError("시작일을 입력해 주세요.");
        const records = mine.records.filter((p) => p.start !== selected);
        if (start) records.push({ start, end: end || null });
        records.sort((a, b) => a.start.localeCompare(b.start));
        if (
          records.some(
            (p, i) => i > 0 && (records[i - 1].end || today) >= p.start
          )
        )
          return setError("기록이 겹쳐요. 이전 기록의 종료일을 확인해 주세요.");
        setBusy(true);
        const res = await api.put<View>("/cycle", {
          ...mine,
          share,
          interval,
          duration,
          records,
        });
        setBusy(false);
        if (res.status === 200 && res.data?.mine) saved(res.data);
        else
          setError(
            res.status === 409
              ? "연결이나 기록이 변경됐어요. 닫고 다시 열어 주세요."
              : "저장하지 못했어요. 다시 시도해 주세요."
          );
      }}
    >
      <h3>내 생리 기록</h3>
      <select
        aria-label="기록 선택"
        value={selected}
        onChange={(e) => {
          const p = mine.records.find((v) => v.start === e.target.value);
          setSelected(p?.start || "");
          setStart(p?.start || "");
          setEnd(p?.end || "");
        }}
      >
        <option value="">새 기록</option>
        {[...mine.records].reverse().map((p) => (
          <option key={p.start} value={p.start}>
            {p.start} ~ {p.end || "진행 중"}
          </option>
        ))}
      </select>
      <div>
        <label>
          실제 시작일
          <input
            type="date"
            min="1900-01-01"
            max={today}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <label>
          종료일 (진행 중이면 비움)
          <input
            type="date"
            min={start}
            max={today}
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </label>
      </div>
      {!start && !ongoing && day <= today && (
        <button type="button" onClick={() => setStart(day)}>
          {format(day)} 시작으로 입력
        </button>
      )}
      <div>
        <label>
          평균 지속 기간 (일)
          <input
            required
            type="number"
            min="1"
            max="364"
            name="duration"
            defaultValue={mine.duration}
          />
        </label>
        <label>
          평균 주기 (일)
          <input
            required
            type="number"
            min="15"
            max="365"
            name="interval"
            defaultValue={mine.interval}
          />
        </label>
      </div>
      <h3>
        <label>
          <input
            type="checkbox"
            disabled={!mine.link}
            checked={!!share}
            onChange={(e) =>
              setShare(
                e.target.checked
                  ? { actual: false, periods: false, ovulation: false }
                  : null
              )
            }
          />{" "}
          파트너 공유
        </label>
      </h3>
      {share && (
        <>
          {(Object.keys(labels) as (keyof Share)[]).map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={share[k]}
                onChange={(e) => setShare({ ...share, [k]: e.target.checked })}
              />{" "}
              {labels[k]}
            </label>
          ))}
          {share.periods && !share.actual && (
            <p>이번 공유 예정 기간이 끝난 다음 날부터 새 예측이 보여요.</p>
          )}
          {(share.periods || share.ovulation) && (
            <p>예측이 바뀌면 파트너가 실제 시작일을 짐작할 수 있어요.</p>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy}>
        저장하고 내 주기 보기
      </button>
    </form>
  );
}
