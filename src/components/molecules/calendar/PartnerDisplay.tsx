"use client";
import SettingSwitch from "@components/settings/SettingSwitch";
import { usePersonalCalendar } from "./personal";

export default function PartnerDisplay() {
  const { view, mode, display } = usePersonalCalendar();
  if (!view?.partner) return null;
  const enabled = mode === "partner";
  return (
    <section className="my-4 rounded-xl bg-white p-4">
      <SettingSwitch
        label="공유받은 날짜 표시"
        checked={enabled}
        onChange={(value) => display(view, value ? "partner" : "off")}
      />
    </section>
  );
}
