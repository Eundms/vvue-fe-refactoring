import PartnerDisplay from '@components/molecules/calendar/PartnerDisplay';
import PasswordSettings from '@components/settings/PasswordSettings';
import ActivitySettings from '@components/settings/ActivitySettings';
import QuietHours from '@components/settings/QuietHours';
import ReminderSettings from '@components/settings/ReminderSettings';
import DevicePushToggle from '@components/DevicePushToggle';

export default function SettingsPage() {
  return (
    <main className="h-full overflow-y-auto bg-gray-100 px-4 pb-24 pt-5">
      <PasswordSettings />
      <PartnerDisplay />
      <h2 className="px-2 text-sm font-semibold text-gray-700">알림</h2>
      <DevicePushToggle />
      <ReminderSettings />
      <QuietHours />
      <ActivitySettings />
    </main>
  );
}
