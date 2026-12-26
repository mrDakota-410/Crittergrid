import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

async function run(action: () => Promise<void>): Promise<void> {
  try {
    await action();
  } catch {
    // Browsers and unsupported platforms should stay silent.
  }
}

export function hapticCorrect(): void {
  void run(() => Haptics.impact({ style: ImpactStyle.Light }));
}

export function hapticWrong(): void {
  void run(() => Haptics.notification({ type: NotificationType.Error }));
}

export function hapticHint(): void {
  void run(() => Haptics.impact({ style: ImpactStyle.Light }));
}

export function hapticWin(): void {
  void run(() => Haptics.notification({ type: NotificationType.Success }));
}
