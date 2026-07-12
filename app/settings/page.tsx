import { ProfileSettings } from "@/components/settings/profile-settings";
import { AlertRulesSettings } from "@/components/settings/alert-rules-settings";

export default function SettingsPage() {
  return (
    <>
      <ProfileSettings />
      <AlertRulesSettings />
    </>
  );
}
