import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";

export const CLOUD_PROGRESS_KEY = "crittergrid_progress_v1";

interface CloudBackupPlugin {
  read(options: { key: string }): Promise<{ value: string | null }>;
  write(options: { key: string; value: string }): Promise<{ ok: boolean }>;
  addListener(
    eventName: "cloudChange",
    listenerFunc: (event: { value: string | null }) => void,
  ): Promise<PluginListenerHandle>;
}

const CloudBackup = registerPlugin<CloudBackupPlugin>("CloudBackup");

function isNativeCloudPlatform(): boolean {
  try {
    const platform = Capacitor.getPlatform();
    return Capacitor.isNativePlatform() && (platform === "ios" || platform === "android");
  } catch {
    return false;
  }
}

export async function readCloudProgress(): Promise<string | null> {
  if (!isNativeCloudPlatform()) return null;
  try {
    const result = await CloudBackup.read({ key: CLOUD_PROGRESS_KEY });
    return typeof result.value === "string" ? result.value : null;
  } catch {
    return null;
  }
}

export async function writeCloudProgress(value: string): Promise<void> {
  if (!isNativeCloudPlatform()) return;
  try {
    await CloudBackup.write({ key: CLOUD_PROGRESS_KEY, value });
  } catch {
    // Local gameplay should continue even if cloud backup is unavailable.
  }
}

export async function listenForCloudProgress(
  onChange: (value: string | null) => void,
): Promise<void> {
  if (!isNativeCloudPlatform()) return;
  try {
    await CloudBackup.addListener("cloudChange", (event) => {
      onChange(typeof event.value === "string" ? event.value : null);
    });
  } catch {
    // Android Auto Backup restores on reinstall and does not emit live iCloud-style updates.
  }
}
