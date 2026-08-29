import { getStorage } from '../lib/storage';
import { getRemainingMs } from '../background/session';

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing element: ${id}`);
  }
  return el;
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

async function render(): Promise<void> {
  const storage = await getStorage();
  const remaining = getRemainingMs(storage.session.targetEndTime);
  $('countdown').textContent = formatRemaining(remaining);
  if (remaining === 0) {
    window.history.back();
  }
}

function openSettings(): void {
  void chrome.runtime.openOptionsPage();
}

function goBack(): void {
  if (window.history.length > 1) {
    window.history.back();
  } else {
    window.location.href = 'about:blank';
  }
}

document.getElementById('open-settings')?.addEventListener('click', openSettings);
document.getElementById('back-button')?.addEventListener('click', goBack);
void render();
setInterval(() => void render(), 1000);
