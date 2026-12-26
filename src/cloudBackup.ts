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

function isIosNative(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "ios";
  } catch {
    return false;
  }
}

export async function readCloudProgress(): Promise<string | null> {
  if (!isIosNative()) return null;
  try {
    const result = await CloudBackup.read({ key: CLOUD_PROGRESS_KEY });
    return typeof result.value === "string" ? result.value : null;
  } catch {
    return null;
  }
}

export async function writeCloudProgress(value: string): Promise<void> {
  if (!isIosNative()) return;
  try {
    await CloudBackup.write({ key: CLOUD_PROGRESS_KEY, value });
  } catch {
    // Local gameplay should continue even if iCloud is unavailable.
  }
}

export async function listenForCloudProgress(
  onChange: (value: string | null) => void,
): Promise<void> {
  if (!isIosNative()) return;
  try {
    await CloudBackup.addListener("cloudChange", (event) => {
      onChange(typeof event.value === "string" ? event.value : null);
    });
  } catch {
    // Ignore listener setup failures on unsupported builds.
  }
}
