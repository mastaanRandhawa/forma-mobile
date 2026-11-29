/**
 * Notification preferences are kept on the server too, because the server
 * decides what to send. The phone keeps a copy so the screen works offline.
 *
 *  • first sync on a phone: an "off" on either side stays off
 *  • after that the server wins, unless a change here hasn't reached it yet
 *  • a change that fails to send is kept and retried on the next launch or resume
 */
import { api } from "@/api/client";
import type { LocalPrefs, NotificationPreference } from "@/api/types";
import { readRaw, writeJSON } from "./storage";

export interface NotificationSettings {
  notifications: LocalPrefs["notifications"];
  hour: number;
  minute: number;
}

/** the phone's and the server's untouched reminder times */
const APP_DEFAULT = { hour: 17, minute: 30 };
const SERVER_DEFAULT = "18:00";

interface SyncState {
  synced: boolean;
  /** a change made here that the server doesn't have yet */
  pending: NotificationSettings | null;
}

const key = (userId: string) => `forma.notif-sync.${userId}`;
const read = async (userId: string): Promise<SyncState> => (await readRaw<SyncState>(key(userId))) ?? { synced: false, pending: null };

const pad = (n: number) => String(n).padStart(2, "0");

export function toServer(s: NotificationSettings): Partial<NotificationPreference> {
  const n = s.notifications;
  return {
    workoutReminders: n.workoutReminders,
    // one switch here covers both kinds of message from the trainer
    trainerMessages: n.trainerCheckins,
    checkIns: n.trainerCheckins,
    milestones: n.milestones,
    weeklySummary: n.weeklyDigest,
    reminderTime: `${pad(s.hour)}:${pad(s.minute)}`,
  };
}

export function fromServer(p: NotificationPreference): NotificationSettings {
  const [hour, minute] = p.reminderTime.split(":").map(Number);
  return {
    notifications: {
      workoutReminders: p.workoutReminders,
      trainerCheckins: p.trainerMessages && p.checkIns,
      milestones: p.milestones,
      weeklyDigest: p.weeklySummary,
    },
    hour,
    minute,
  };
}

export function firstMerge(here: NotificationSettings, server: NotificationPreference): NotificationSettings {
  const there = fromServer(server);
  const a = here.notifications;
  const b = there.notifications;
  const timeChosenHere = here.hour !== APP_DEFAULT.hour || here.minute !== APP_DEFAULT.minute;
  const time = !timeChosenHere && server.reminderTime !== SERVER_DEFAULT ? there : here;
  return {
    notifications: {
      workoutReminders: a.workoutReminders && b.workoutReminders,
      trainerCheckins: a.trainerCheckins && b.trainerCheckins,
      milestones: a.milestones && b.milestones,
      weeklyDigest: a.weeklyDigest && b.weeklyDigest,
    },
    hour: time.hour,
    minute: time.minute,
  };
}

// one request at a time, so an older change can never land after a newer one
let queue: Promise<unknown> = Promise.resolve();
const enqueue = <T>(job: () => Promise<T>): Promise<T> => {
  const next = queue.then(job, job);
  queue = next.catch(() => {});
  return next;
};
/** bumped on every change here, so a slow sync can't undo one made meanwhile */
let changes = 0;

/** Call with the full settings after any change. Rejects if the server didn't get it. */
export function saveNotificationSettings(userId: string, settings: NotificationSettings): Promise<void> {
  const mine = ++changes;
  return enqueue(async () => {
    if (mine !== changes) return; // a newer change is queued behind this one
    const state = await read(userId);
    writeJSON(key(userId), { ...state, pending: settings });
    await api.notifications.updatePreferences(toServer(settings));
    if (mine === changes) writeJSON(key(userId), { synced: true, pending: null });
  });
}

/** Run on launch and resume. Returns settings the phone should adopt, or null. */
export function syncNotificationSettings(userId: string, here: NotificationSettings): Promise<NotificationSettings | null> {
  const seen = changes;
  return enqueue(async () => {
    const state = await read(userId);
    if (state.pending) {
      await api.notifications.updatePreferences(toServer(state.pending));
      writeJSON(key(userId), { synced: true, pending: null });
      return null;
    }
    const server = await api.notifications.preferences();
    if (seen !== changes) return null;
    if (state.synced) return fromServer(server);
    const merged = firstMerge(here, server);
    await api.notifications.updatePreferences(toServer(merged));
    writeJSON(key(userId), { synced: true, pending: null });
    return seen === changes ? merged : null;
  });
}
