import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

let configured = false;

export function configureLocalNotifications() {
  if (configured || Platform.OS === 'web') return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    configureLocalNotifications();
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function scheduleThreeDayFollowUp(
  plantName: string,
  title: string,
  body: string,
): Promise<string | undefined> {
  if (Platform.OS === 'web') return undefined;
  try {
    const allowed = await ensureNotificationPermission();
    if (!allowed) return undefined;

    const triggerDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body: `${plantName}: ${body}`,
        data: { type: 'three_day_checkup', plantName },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
      },
    });
    return id;
  } catch {
    return undefined;
  }
}

export async function cancelScheduledNotification(id?: string): Promise<void> {
  if (!id || Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Ignore stale notification IDs
  }
}
