export interface EngMohammadAndroidBridge {
  isNativeApp(): boolean;
  getAppVersion(): string;
  getAllProjectsJson(): string;
  getProjectByIdJson(id: string): string | null;
  saveProjectJson(recordJson: string): boolean;
  deleteProject(id: string): boolean;
  getLastOpenedProjectId(): string | null;
  setLastOpenedProjectId(id: string): void;
  saveExportedFile(
    base64Data: string,
    fileName: string,
    mimeType: string,
    shareAfterSave: boolean
  ): boolean;
  printPdfBase64(base64Data: string, jobName: string): boolean;
  notifyProjectState(
    projectName: string,
    componentCount: number,
    wireCount: number,
    isSaving: boolean
  ): void;
  openNativeBackupManager(): void;
  showToast(message: string): void;
  isProUnlocked?: () => boolean;
  getProPriceLabel?: () => string;
  purchaseProSku?: (sku: string) => boolean;
  restoreProPurchases?: () => boolean;
}

declare global {
  interface Window {
    EngMohammadAndroid?: EngMohammadAndroidBridge;
    __engMohammadFlushAutoSave?: () => void;
    __engMohammadHandleBackPress?: () => boolean;
    __engMohammadReloadProjectsFromNative?: () => void;
    __elapproOnBillingResult?: (unlocked: boolean, sku?: string, statusCode?: string) => void;
  }
}

export function getAndroidBridge(): EngMohammadAndroidBridge | null {
  if (typeof window === 'undefined') return null;
  const bridge = window.EngMohammadAndroid;
  if (!bridge) return null;
  try {
    return typeof bridge.saveProjectJson === 'function' ? bridge : null;
  } catch {
    return null;
  }
}

export function isNativeAndroidApp(): boolean {
  return getAndroidBridge() !== null;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/**
 * Exports a Blob seamlessly:
 * - On Native Android: saves via MediaStore to Downloads/EngMohammadElectrical/ and triggers native Share/Open Sheet.
 * - On Web: triggers standard browser Blob download.
 */
export async function saveOrDownloadBlob(
  blob: Blob,
  fileName: string,
  mimeType: string,
  shareAfterSave = false
): Promise<void> {
  const bridge = getAndroidBridge();
  if (bridge) {
    try {
      const buf = await blob.arrayBuffer();
      const base64 = arrayBufferToBase64(buf);
      const ok = bridge.saveExportedFile(base64, fileName, mimeType, shareAfterSave);
      if (ok) return;
    } catch {
      // Fall through to standard anchor fallback
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
