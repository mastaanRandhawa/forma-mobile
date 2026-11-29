/** Wires notification-sync to the app's settings stores. */
import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";
import { loadLocalPrefs, usePrefs, useSettings, DEFAULT_PREFS } from "@/api/settings";
import { useAuth } from "@/auth/auth-provider";
import { toast } from "@/components/ui/toast";
import { getDevicePrefs, loadDevicePrefs, setDevicePrefs } from "./device-prefs";
import { saveNotificationSettings, syncNotificationSettings, type NotificationSettings } from "./notification-sync";
import { syncWorkoutReminders } from "./reminders";

/** Mounted once, for a signed-in user: pulls and retries on launch and resume. */
export function useNotificationSync(ready: boolean) {
  const { user } = useAuth();
  const { update } = useSettings();
  const userId = user?.id;
  const updateRef = useRef(update);
  updateRef.current = update;

  useEffect(() => {
    if (!ready || !userId) return;
    const run = async () => {
      // read storage, not React state: state may still hold the defaults at launch
      const [prefs, device] = await Promise.all([loadLocalPrefs(), loadDevicePrefs().then(getDevicePrefs)]);
      const next = await syncNotificationSettings(userId, {
        notifications: (prefs ?? DEFAULT_PREFS).notifications,
        hour: device.reminderHour,
        minute: device.reminderMinute,
      });
      if (!next) return;
      void updateRef.current({ prefs: { notifications: next.notifications } });
      setDevicePrefs({ reminderHour: next.hour, reminderMinute: next.minute });
      await syncWorkoutReminders({ enabled: next.notifications.workoutReminders, days: getDevicePrefs().preferredDays, hour: next.hour, minute: next.minute });
    };
    // offline is fine here: it runs again on the next resume
    const attempt = () => void run().catch(() => {});
    attempt();
    const sub = AppState.addEventListener("change", (s) => s === "active" && attempt());
    return () => sub.remove();
  }, [ready, userId]);
}

/** For the screens that change a notification setting: pass only what changed. */
export function useSaveNotificationSettings() {
  const { user } = useAuth();
  const prefs = usePrefs();
  const latest = useRef(prefs.notifications);
  latest.current = prefs.notifications;

  return useCallback(
    (change: Partial<NotificationSettings["notifications"]>, time?: { hour: number; minute: number }) => {
      if (!user) return;
      latest.current = { ...latest.current, ...change };
      const device = getDevicePrefs();
      saveNotificationSettings(user.id, {
        notifications: latest.current,
        hour: time?.hour ?? device.reminderHour,
        minute: time?.minute ?? device.reminderMinute,
      }).catch(() => toast.error("Saved on this phone. It'll reach your account when you're back online."));
    },
    [user],
  );
}
