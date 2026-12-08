/**
 * Accessibility, Assist Mode & Visual Effect toggles (accessible from PauseScene).
 */

export interface AssistState {
  slowMo: boolean;
  infiniteDash: boolean;
  calmEcho: boolean;
  scanlines: boolean;
}

class AssistSettings {
  slowMo = false;
  infiniteDash = false;
  calmEcho = false;
  scanlines = false;

  get timeScale(): number {
    return this.slowMo ? 0.8 : 1;
  }

  toggleSlowMo(): boolean {
    this.slowMo = !this.slowMo;
    return this.slowMo;
  }

  toggleInfiniteDash(): boolean {
    this.infiniteDash = !this.infiniteDash;
    return this.infiniteDash;
  }

  toggleCalmEcho(): boolean {
    this.calmEcho = !this.calmEcho;
    return this.calmEcho;
  }

  toggleScanlines(): boolean {
    this.scanlines = !this.scanlines;
    return this.scanlines;
  }

  reset(): void {
    this.slowMo = false;
    this.infiniteDash = false;
    this.calmEcho = false;
    this.scanlines = true;
  }
}

export const assist = new AssistSettings();
