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
  range,
  labels,
  short,
  type View,
  type Layer,
  type Edit,
  type Display,
  type Share,
} from "./personal";
import styles from "./personal.module.css";

function Flower() {
  return (
    <svg width="22" height="22" viewBox="0 0 28 28" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <path
          key={i}
          transform={"rotate(" + 72 * i + " 14 14)"}
          d="M14 13 C7 9.4 8.3 2 14 2 C19.7 2 21 9.4 14 13Z"
          fill="#FFD6E5"
          stroke="#E55D8C"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ))}
      <circle
        cx="14"
        cy="14"
        r="3.4"
        stroke="#DE527F"
        fill="#FA7BA4"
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
  saved: (data: View, mode: Display) => void;
};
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
        <Flower />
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
  saved,
  close,
}: Props & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [info, setInfo] = useState(false);
  const [day, setDay] = useState(selected);
  const [editing, setEditing] = useState<"dates" | "settings" | null>(null);
  const { today } = view;
  const hit = mine.records.find((p) => covers(p, day, today));
  const latest = mine.records[mine.records.length - 1];
  const next =
    personal.periods?.find((p) => covers(p, day, today)) ||
    personal.periods?.[0];
  const windowIndex =
    personal.fertile?.findIndex((p) => covers(p, day, today)) ?? -1;
  const index = Math.max(0, windowIndex);
  const reference = personal.ovulation?.[index];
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
          예정일은 최근 시작일과 평균 간격으로 계산해요. 예상 배란일은 예정
          시작일 14일 전, 예상 가임기는 그날까지 6일간이에요. 실제와 다를 수
          있어 피임 기준으로 사용할 수 없어요.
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
            onClickDay={(d) => setDay(calendarDay(d))}
            tileClassName={({ date, view }) =>
              view === "month" ? tile(date) : null
            }
          />
          <div className={styles.summary}>
            <div>
              생리 기간<b>{range(hit || latest)}</b>
            </div>
            <div>
              다음 생리 예정일<b>{range(next)}</b>
            </div>
            <div>
              예상 가임기<b>{range(personal.fertile?.[index])}</b>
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
          day={day}
          today={today}
          mode={mode}
          cancel={() => setEditing(null)}
          commit={(data, display) => {
            saved(data, display);
            setEditing(null);
            close();
          }}
        />
      )}
    </dialog>
  );
}

function Editor({
  settings,
  mine,
  day,
  today,
  mode,
  cancel,
  commit,
}: {
  mine: Edit;
  day: string;
  today: string;
  mode: Display;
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
  const [share, setShare] = useState(mine.share);
  const [display, setDisplay] = useState(mode);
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
          const form = new FormData(e.currentTarget);
          const interval = settings
              ? Number(form.get("interval"))
              : mine.interval,
            duration = settings ? Number(form.get("duration")) : mine.duration;
          if (duration >= interval)
            return setError("지속 기간은 시작 간격보다 짧아야 해요.");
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
          const result = await api.put<View>(
            "/cycle",
            { ...mine, records, share, interval, duration },
            { timeout: 15000 }
          );
          setBusy(false);
          if (result.status === 200 && result.data?.mine)
            commit(result.data, display);
          else
            setError(
              result.status === 409
                ? "기록이나 연결이 바뀌었어요. 다시 열어 주세요."
                : "저장하지 못했어요. 연결과 입력 내용을 확인해 주세요."
            );
        }}
      >
        <fieldset disabled={busy}>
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
            <>
              <label>
                평균 지속 기간
                <input
                  aria-label="평균 지속 기간"
                  name="duration"
                  type="number"
                  min="1"
                  max="364"
                  required
                  defaultValue={mine.duration}
                />
                일
              </label>
              <label>
                평균 시작 간격
                <input
                  aria-label="평균 시작 간격"
                  name="interval"
                  type="number"
                  min="15"
                  max="365"
                  required
                  defaultValue={mine.interval}
                />
                일
              </label>
              <SettingSwitch
                label="내 달력에 표시"
                checked={display === "personal"}
                onChange={(on) => setDisplay(on ? "personal" : "off")}
              />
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
                  <div className={styles.consent}>
                    {(Object.keys(labels) as (keyof Share)[]).map((k) => (
                      <SettingSwitch
                        key={k}
                        label={labels[k]}
                        checked={share[k]}
                        onChange={(value) => setShare({ ...share, [k]: value })}
                      />
                    ))}
                  </div>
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
            </>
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
