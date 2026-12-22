"use client";
import { useEffect, useRef, useState } from "react";
import Calendar from "react-calendar";
import moment from "moment";
import api from "apis";
import { calendarCell, calendarDay } from "utils/calendarDay";
import { ActionButton } from "@components/atoms/button/ActionButton";
import SettingSwitch from "@components/settings/SettingSwitch";
import {
  IoChevronBack,
  IoOptionsOutline,
  IoTimeOutline,
  IoInformationCircleOutline,
  IoShareSocialOutline,
  IoLockClosedOutline,
} from "react-icons/io5";
import {
  covers,
  dayStyle,
  dateFields,
  sharedLabels,
  saveDisplay,
  range,
  labels,
  short,
  shift,
  type View,
  type Layer,
  type Edit,
  type Display,
  type Share,
} from "./personal";
import styles from "./personal.module.css";

const flowerColors = {
  gray: { stroke: "#929BA6", fill: "none", center: "none" },
  blue: { stroke: "#3982DF", fill: "#8ABBFF", center: "#3982DF" },
  pink: { stroke: "#E55D8C", fill: "#FFA7C3", center: "#E55D8C" },
  header: { stroke: "#E55D8C", fill: "#FFD6E5", center: "#FA7BA4" },
};

function Flower({ tone = "header" }: { tone?: keyof typeof flowerColors }) {
  const { stroke, fill, center } = flowerColors[tone];
  return (
    <svg width="22" height="22" viewBox="0 0 28 28" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <path
          key={i}
          transform={"rotate(" + 72 * i + " 14 14)"}
          d="M14 13 C7 9.4 8.3 2 14 2 C19.7 2 21 9.4 14 13Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ))}
      <circle
        cx="14"
        cy="14"
        r="3.4"
        stroke={stroke}
        fill={center}
        strokeWidth="1.2"
      />
    </svg>
  );
}

type Props = {
  view: View;
  mine: Edit;
  personal: Layer;
  selected: string;
  mode: Display;
  layer?: Layer;
  options: Share;
  saved: (data: View) => void;
};
type CalendarSelection = Pick<Props, "view" | "mode" | "selected" | "layer">;

function flowerTone({ view, layer, selected }: CalendarSelection) {
  if (!layer) return "gray";
  if (sharedLabels(layer, selected, view.today).length) return "blue";
  if (
    layer.ovulation?.includes(selected) ||
    layer.fertile?.some((p) => covers(p, selected, view.today))
  ) return "pink";
  return "gray";
}

export function SharedDates(props: CalendarSelection & {
  partner: Layer;
  display: (view: View, mode: Display) => void;
}) {
  const { view, partner, selected, mode, display } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const tone = flowerTone(props);
  const month = moment.utc(selected);
  const first = month.clone().startOf("month").format("YYYY-MM-DD");
  const last = month.clone().endOf("month").format("YYYY-MM-DD");
  const rows = dateFields.flatMap((key) => {
    const dates = key === "ovulation"
      ? partner.ovulation?.map((day) => ({ start: day, end: day }))
      : partner[key];
    return (dates ?? [])
      .filter((p) => p.start <= last && (p.end ?? view.today) >= first)
      .map((period) => ({ key, period }));
  });
  return (
    <>
      <button
        className={styles.flower}
        aria-label="공유받은 날짜 열기"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Flower tone={tone} />
      </button>
      <dialog ref={dialog} className={styles.sheet} aria-label="공유받은 날짜">
        <header>
          <h2 className="vvue-type-header-title">
            <Flower tone={tone} />
            {month.format("M월")} 공유받은 날짜
          </h2>
          <button type="button" onClick={() => dialog.current?.close()}>닫기</button>
        </header>
        <dl className={styles.sharedDates}>
          {rows.map(({ key, period }) => (
            <div key={key + period.start}>
              <dt>{labels[key]}</dt>
              <dd>{range(period)}</dd>
            </div>
          ))}
        </dl>
        {!rows.length && <p className={styles.info}>이달에 공유받은 날짜가 없어요.</p>}
        <SettingSwitch
          label="공유받은 날짜 표시"
          checked={mode === "partner"}
          onChange={(on) => display(view, on ? "partner" : "off")}
        />
      </dialog>
    </>
  );
}

export function PersonalDates(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className={styles.flower}
        aria-label="개인 기록 열기"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Flower tone={flowerTone(props)} />
      </button>
      {open && <Panel {...props} close={() => setOpen(false)} />}
    </>
  );
}

function Panel({
  view,
  mine,
  personal,
  selected,
  mode,
  options,
  saved,
  close,
}: Props & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [month, setMonth] = useState(selected.slice(0, 7));
  const [info, setInfo] = useState(false);
  const [day, setDay] = useState(selected);
  const [editing, setEditing] = useState<"dates" | "settings" | null>(null);
  const { today } = view;
  const hit = mine.records.find((p) => covers(p, day, today));
  const latest = mine.records[mine.records.length - 1];
  const next =
    personal.periods?.find((p) => covers(p, day, today)) ||
    personal.periods?.[0];
  const windows = personal.fertile ?? [];
  const selectedWindow = day.startsWith(month)
    ? windows.find((p) => covers(p, day, today))
    : undefined;
  const inMonth = windows.filter(
    (p) => p.end?.startsWith(month) || p.start.startsWith(month)
  );
  const fertile =
    selectedWindow ??
    inMonth.find((p) => p.end && p.end >= day) ??
    inMonth.at(-1);
  const reference = fertile?.end;
  const history = view.history;
  const auto =
    mine.automatic?.interval && history && history.cycles > 0
      ? history
      : undefined;
  const variable = history?.variable;
  const unavailable = latest && !personal.periods?.length;
  const startRange =
    latest && auto && variable && auto.shortest !== auto.longest && !unavailable
      ? {
          start: shift(latest.start, auto.shortest),
          end: shift(latest.start, auto.longest),
        }
      : undefined;
  const showRange = startRange && startRange.end >= today;
  const limited =
    variable || (!auto && (mine.interval < 21 || mine.interval > 35));
  const tile = dayStyle(personal, today);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={styles.panel}
      aria-label="개인 기록"
      onCancel={close}
    >
      <header>
        <button aria-label="달력으로" onClick={close}>
          <IoChevronBack size={20} />
        </button>
        <h1 className="vvue-type-header-title">
          <Flower />
          개인 기록
        </h1>
        <button
          aria-label="예상일 안내"
          aria-expanded={info}
          aria-controls="personal-info"
          onClick={() => setInfo(!info)}
        >
          <IoInformationCircleOutline size={23} />
        </button>
      </header>
      <div className={styles.content}>
        <div id="personal-info" hidden={!info} className={styles.info}>
          생리 시작일이 주기 1일째예요. 28일 주기라면 14일째를 배란일로, 그날과
          앞선 5일을 가임기로 예상해요. 실제 날짜는 달라질 수 있어요. 피임
          기준으로 사용하지 마세요.
        </div>
        <section className={styles.box}>
          <Calendar
            className="personal-dates"
            locale="ko"
            calendarType="gregory"
            value={calendarCell(day)}
            next2Label={null}
            prev2Label={null}
            showNeighboringMonth={false}
            formatDay={(_, d) => String(d.getDate())}
            onActiveStartDateChange={({ activeStartDate }) => {
              if (activeStartDate)
                setMonth(calendarDay(activeStartDate).slice(0, 7));
            }}
            onClickDay={(d) => {
              setDay(calendarDay(d));
              setMonth(calendarDay(d).slice(0, 7));
            }}
            tileClassName={({ date, view }) =>
              view === "month" ? tile(date) : null
            }
          />
          <div className={styles.summary}>
            <div>
              생리 기간<b>{range(hit || latest)}</b>
            </div>
            <div>
              {showRange ? "예상 시작일 범위" : "다음 생리 예정일"}
              <b>{range(showRange ? startRange : next)}</b>
            </div>
            <div>
              예상 가임기<b>{range(fertile)}</b>
            </div>
            <div>
              예상 배란일
              <b>
                {reference
                  ? short(reference) +
                    " (" +
                    "일월화수목금토"[moment.utc(reference).day()] +
                    ")"
                  : "—"}
              </b>
            </div>
          </div>
          {unavailable ? (
            <p className={styles.caution}>
              기록 간격과 생리 기간을 확인해 주세요. 지금은 예상일을 계산하기
              어려워요.
            </p>
          ) : limited && latest ? (
            <p className={styles.caution}>
              {showRange &&
                "최근 가장 짧은 주기와 긴 주기로 시작일 범위를 표시했어요. "}
              {variable ? "최근 기록으로는" : "설정한 주기로는"} 가임기와
              배란일을 예측하기 어려워요.
            </p>
          ) : null}
        </section>
        <div className={styles.actions}>
          <ActionButton
            className={styles.primary}
            onClick={() => setEditing("dates")}
          >
            {latest ? "날짜 수정" : "기록하기"}
          </ActionButton>
          <button
            className={styles.settings}
            onClick={() => setEditing("settings")}
          >
            <IoOptionsOutline size={18} aria-hidden />
            설정
          </button>
        </div>
      </div>
      {editing && (
        <Editor
          settings={editing === "settings"}
          mine={mine}
          history={history}
          day={day}
          today={today}
          mode={mode}
          options={options}
          cancel={() => setEditing(null)}
          commit={(data) => {
            saved(data);
            setEditing(null);
            close();
          }}
        />
      )}
    </dialog>
  );
}

const averages = [
  { field: "duration", label: "평균 생리 기간", min: 1, max: 364 },
  { field: "interval", label: "평균 생리 주기", min: 15, max: 365 },
] as const;

function DateSwitches({ name, value, onChange }: {
  name: string;
  value: Share;
  onChange: (fields: Share) => void;
}) {
  return (
    <div className={styles.consent} role="group" aria-label={name}>
      {dateFields.map((field) => (
        <SettingSwitch
          key={field}
          label={labels[field]}
          checked={value[field]}
          onChange={(checked) => onChange({ ...value, [field]: checked })}
        />
      ))}
    </div>
  );
}

function Editor({
  history,
  settings,
  mine,
  day,
  today,
  mode,
  options,
  cancel,
  commit,
}: {
  history?: View["history"];
  mine: Edit;
  day: string;
  today: string;
  mode: Display;
  options: Share;
  settings: boolean;
  cancel: () => void;
  commit: Props["saved"];
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const ongoing = mine.records.find((p) => !p.end);
  const initial = settings
    ? undefined
    : mine.records.find((p) => covers(p, day, today)) ||
      ongoing ||
      mine.records[mine.records.length - 1];
  const [selected, setSelected] = useState(initial?.start || "");
  const newStart = day <= today ? day : today;
  const [start, setStart] = useState(initial?.start || newStart);
  const [end, setEnd] = useState(initial?.end || "");
  const [active, setActive] = useState(!initial?.end);
  const [adjustments, setAdjustments] = useState({
    interval: mine.automatic?.interval ? null : String(mine.interval),
    duration: mine.automatic?.duration ? null : String(mine.duration),
  });
  const automatic = {
    interval: adjustments.interval === null,
    duration: adjustments.duration === null,
  };
  const means = {
    interval: history?.interval || 28,
    duration: history?.duration || 5,
  };
  const [share, setShare] = useState(mine.share);
  const [display, setDisplay] = useState(mode);
  const [fields, setFields] = useState(options);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <dialog
      className={styles.sheet}
      ref={ref}
      aria-label="기록 설정"
      onCancel={(e) => {
        e.stopPropagation();
        if (busy) e.preventDefault();
        else cancel();
      }}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (settings && display === "personal" && !Object.values(fields).some(Boolean))
            return setError("내 달력에 표시할 항목을 선택해 주세요.");
          const sameSharing = dateFields.every((key) => share?.[key] === mine.share?.[key]);
          const displayOnly = settings && sameSharing && averages.every(({ field }) =>
            adjustments[field] === (mine.automatic?.[field] ? null : String(mine[field]))
          );
          const selection = { ...fields, enabled: display === "personal" };
          const interval = Number(adjustments.interval ?? 28);
          const duration = Number(adjustments.duration ?? 5);
          if (
            settings && !displayOnly &&
            (adjustments.interval !== null || adjustments.duration !== null) &&
            Number(adjustments.duration ?? means.duration) >=
              Number(adjustments.interval ?? means.interval)
          )
            return setError("생리 기간은 주기보다 짧아야 해요.");
          if (share && !Object.values(share).some(Boolean))
            return setError("공유할 항목을 선택해 주세요.");
          if (!settings && !start) return setError("시작일을 입력해 주세요.");
          const records = mine.records.filter((p) => p.start !== selected);
          if (!settings && start)
            records.push({ start, end: active ? null : end });
          records.sort((a, b) => a.start.localeCompare(b.start));
          if (
            records.some(
              (p, i) => i > 0 && (records[i - 1].end || today) >= p.start
            )
          )
            return setError(
              "날짜가 겹쳐요. 이전 기록의 종료일을 확인해 주세요."
            );
          setBusy(true);
          const result = displayOnly
            ? await saveDisplay(mine, selection)
            : await api.put<View>(
                "/cycle",
                { ...mine, records, share, interval, duration, automatic,
                  display: settings ? selection : undefined },
                { timeout: 15000 }
              );
          setBusy(false);
          if (result.status === 200 && result.data?.mine && (!settings || result.data.mine.display))
            commit(result.data);
          else
            setError(
              result.status === 409
                ? "기록이나 연결이 바뀌었어요. 다시 열어 주세요."
                : "저장하지 못했어요. 연결과 입력 내용을 확인해 주세요."
            );
        }}
      >
        <fieldset disabled={busy} className={settings ? styles.settingsLayout : undefined}>
          <header>
            <h2 className="vvue-type-header-title">
              <Flower />
              {settings ? "설정" : "개인 기록"}
            </h2>
            <button type="button" onClick={cancel}>
              취소
            </button>
          </header>
          {!settings && (
            <>
              {mine.records.length > 0 && (
                <select
                  aria-label="기록 선택"
                  value={selected}
                  onChange={(e) => {
                    const p = mine.records.find(
                      (r) => r.start === e.target.value
                    );
                    setSelected(p?.start || "");
                    setStart(p?.start || newStart);
                    setEnd(p?.end || "");
                    setActive(!p?.end);
                    setError("");
                  }}
                >
                  <option value="">새 기록</option>
                  {[...mine.records].reverse().map((p) => (
                    <option key={p.start} value={p.start}>
                      {p.start} ~ {p.end || "진행 중"}
                    </option>
                  ))}
                </select>
              )}
              <label>
                시작일
                <input
                  type="date"
                  required
                  min="1900-01-01"
                  max={today}
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                />
              </label>
              {!start && day <= today && (
                <button
                  className={styles.settings}
                  type="button"
                  onClick={() => setStart(day)}
                >
                  {short(day)} 시작으로 입력
                </button>
              )}
              <label>
                종료일
                {active ? (
                  <span>—</span>
                ) : (
                  <input
                    type="date"
                    min={start}
                    max={today}
                    required
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                  />
                )}
              </label>
              <SettingSwitch
                label="진행 중"
                checked={active}
                onChange={(on) => {
                  setActive(on);
                  setEnd(on ? "" : today);
                }}
              />
              <p>
                {mine.share?.actual ? (
                  <>
                    <IoShareSocialOutline />
                    공유 중
                  </>
                ) : (
                  <>
                    <IoLockClosedOutline />
                    나만 보기
                  </>
                )}
              </p>
            </>
          )}
          {settings && (
            <div className={styles.settingsBody}>
              {averages.map(({ field, label, min, max }) => {
                const auto = automatic[field];
                const mean = means[field];
                const value = adjustments[field] ?? String(mean);
                const count =
                  field === "interval" ? history?.cycles : history?.completed;
                const change = (v: string | null) =>
                  setAdjustments((prev) => ({ ...prev, [field]: v }));
                const step = (delta: number) =>
                  change(
                    String(
                      Math.max(
                        min,
                        Math.min(max, Number(value || mean) + delta)
                      )
                    )
                  );
                return (
                  <div className={styles.average} key={field}>
                    <div>
                      <label htmlFor={"average-" + field}>{label}</label>
                      {auto ? (
                        <small>
                          {count
                            ? "자동 · 최근 " +
                              count +
                              (field === "interval" ? "개 주기" : "건")
                            : "자동 · 기본값"}
                        </small>
                      ) : (
                        history && (
                          <button
                            className={styles.restore}
                            type="button"
                            aria-label={label + " 자동으로 복원"}
                            onClick={() => change(null)}
                          >
                            자동 {mean}일로 복원
                          </button>
                        )
                      )}
                    </div>
                    <div className={styles.stepper}>
                      <button
                        type="button"
                        aria-label={label + " 하루 줄이기"}
                        onClick={() => step(-1)}
                        disabled={Number(value) <= min}
                      >
                        −
                      </button>
                      <div>
                        <input
                          id={"average-" + field}
                          type="number"
                          inputMode="numeric"
                          min={auto ? undefined : min}
                          max={auto ? undefined : max}
                          required
                          value={value}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) => change(e.target.value)}
                        />
                        일
                      </div>
                      <button
                        type="button"
                        aria-label={label + " 하루 늘리기"}
                        onClick={() => step(1)}
                        disabled={Number(value) >= max}
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
              <SettingSwitch
                label="내 달력에 표시"
                checked={display === "personal"}
                onChange={(on) => setDisplay(on ? "personal" : "off")}
              />
              {display === "personal" && (
                <DateSwitches name="내 달력에 표시" value={fields} onChange={setFields} />
              )}
              <SettingSwitch
                label="상대방과 공유"
                checked={!!share}
                onChange={(on) =>
                  setShare(
                    on
                      ? {
                          actual: false,
                          periods: false,
                          fertile: false,
                          ovulation: false,
                        }
                      : null
                  )
                }
              />
              {share && (
                <>
                  <DateSwitches name="상대방과 공유" value={share} onChange={setShare} />
                  {share.periods && !share.actual && (
                    <p className={styles.note}>
                      <IoTimeOutline aria-hidden />
                      이번 예정 기간이 끝난 다음 날 새 예정일이 보여요.
                    </p>
                  )}
                  {((share.periods && !share.actual) ||
                    share.fertile ||
                    share.ovulation) && (
                    <p className={styles.note}>
                      <IoLockClosedOutline aria-hidden />
                      <span>
                        {!share.actual &&
                          "상대방이 예상 날짜의 변화로 실제 시작일을 짐작할 수 있어요. "}
                        {(share.fertile || share.ovulation) &&
                          "가임기와 배란일은 서로 유추할 수 있어요."}
                      </span>
                    </p>
                  )}
                </>
              )}
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          <ActionButton type="submit" className={styles.primary}>
            {busy ? "저장 중…" : "저장하기"}
          </ActionButton>
        </fieldset>
      </form>
    </dialog>
  );
}
