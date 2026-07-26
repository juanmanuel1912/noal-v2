import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

// Unit 4 (BR-MATCH-09/10/11): two LOCAL reminders per confirmed match —
// 8pm the night before, and 1 hour before the date. Purely client-side,
// no server push in this MVP. Idempotent per match via an AsyncStorage flag.

const STORAGE_PREFIX = "match-notifications-scheduled:";

function storageKey(matchId: string): string {
  return `${STORAGE_PREFIX}${matchId}`;
}

// 8pm (local time) on the day before the date.
export function nightBefore(matchDate: Date): Date {
  const d = new Date(matchDate);
  d.setDate(d.getDate() - 1);
  d.setHours(20, 0, 0, 0);
  return d;
}

export function oneHourBefore(matchDate: Date): Date {
  return new Date(matchDate.getTime() - 60 * 60 * 1000);
}

export async function scheduleMatchReminders(
  matchId: string,
  matchDate: string | Date,
): Promise<void> {
  try {
    // Idempotency: never schedule twice for the same match (repeat visits).
    const already = await AsyncStorage.getItem(storageKey(matchId));
    if (already) return;

    // Graceful permission handling: if denied, skip silently (BR-MATCH-11 —
    // reminders are best-effort, never block the screen).
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== "granted") return;

    const date =
      typeof matchDate === "string" ? new Date(matchDate) : matchDate;
    const now = new Date();

    const reminders: { when: Date; title: string; body: string }[] = [
      {
        when: nightBefore(date),
        title: "Your date is tomorrow!",
        body: "Get ready — your date is coming up tomorrow.",
      },
      {
        when: oneHourBefore(date),
        title: "Your date is in 1 hour!",
        body: "Time to head out — your date starts in an hour.",
      },
    ];

    for (const reminder of reminders) {
      // BR-MATCH-10: never schedule a reminder whose time already passed.
      if (reminder.when.getTime() <= now.getTime()) continue;
      await Notifications.scheduleNotificationAsync({
        content: { title: reminder.title, body: reminder.body },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminder.when,
        },
      });
    }

    await AsyncStorage.setItem(storageKey(matchId), new Date().toISOString());
  } catch {
    // Notifications are best-effort — never let scheduling break the screen.
  }
}