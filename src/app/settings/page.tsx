import PasswordSettings from '@components/settings/PasswordSettings';
import ActivitySettings from '@components/settings/ActivitySettings';
import QuietHours from '@components/settings/QuietHours';
import ReminderSettings from '@components/settings/ReminderSettings';
import DevicePushToggle from '@components/DevicePushToggle';

export default function SettingsPage() {
  return (
    <main className="h-full overflow-y-auto bg-gray-100 px-2 pb-24 pt-5">
      <PasswordSettings />
      <h2 className="px-4 text-sm font-semibold text-gray-700">알림</h2>
      <DevicePushToggle />
      <ReminderSettings />
      <QuietHours />
      <ActivitySettings />
    </main>
  );
}
