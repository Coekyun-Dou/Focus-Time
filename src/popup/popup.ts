import { getStorage } from '../lib/storage';
import { getRemainingMs } from '../background/session';
import { verifyPassword } from '../lib/crypto';

function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing element: ${id}`);
  }
  return el as T;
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
  let storage;
  try {
    storage = await getStorage();
  } catch (error) {
    $('status-text').textContent = 'Error';
    console.error(error);
    return;
  }
  const locked = storage.session.isLocked && Boolean(storage.session.targetEndTime);
  const remaining = getRemainingMs(storage.session.targetEndTime);

  $('status-text').textContent = locked ? 'Locked' : 'Unlocked';
  $('countdown').textContent = locked ? formatRemaining(remaining) : '--:--';
  $('start-form').style.display = locked ? 'none' : 'flex';
  $('active-controls').style.display = locked ? 'flex' : 'none';
  const endBtn = $('end-button');
  endBtn.textContent = storage.settings.passwordHash ? 'Unlock' : 'End session';
  const passwordRow = $('password-row');
  if (passwordRow) {
    passwordRow.style.display = 'none';
  }
}

async function startLock(): Promise<void> {
  const input = $<HTMLInputElement>('duration');
  const minutes = Number(input.value || 25);
  try {
    await chrome.runtime.sendMessage({ type: 'startLock', durationMinutes: minutes });
    window.close();
  } catch (error) {
    console.error(error);
  }
}

async function endLock(): Promise<void> {
  const storage = await getStorage();
  if (storage.settings.passwordHash) {
    const row = $('password-row');
    const input = $<HTMLInputElement>('password-input');
    const error = $('password-error');
    if (row) {
      row.style.display = 'flex';
    }
    input.value = '';
    error.textContent = '';
    input.focus();
    return;
  }
  try {
    await chrome.runtime.sendMessage({ type: 'endLock' });
    window.close();
  } catch (error) {
    console.error(error);
  }
}

async function confirmPassword(): Promise<void> {
  const storage = await getStorage();
  const input = $<HTMLInputElement>('password-input');
  const error = $('password-error');
  const password = input.value;
  if (!password) {
    error.textContent = 'Enter password.';
    return;
  }
  const ok = await verifyPassword(password, storage.settings.salt, storage.settings.passwordHash);
  if (!ok) {
    error.textContent = 'Incorrect password.';
    input.value = '';
    input.focus();
    return;
  }
  try {
    await chrome.runtime.sendMessage({ type: 'endLock' });
    window.close();
  } catch (err) {
    console.error(err);
  }
}

function openOptions(): void {
  chrome.runtime.openOptionsPage();
  window.close();
}

window.onload = () => {
  $('start-form').addEventListener('submit', (event) => {
    event.preventDefault();
    void startLock();
  });
  $('end-button').addEventListener('click', () => void endLock());
  $('confirm-password').addEventListener('click', () => void confirmPassword());
  $('open-options').addEventListener('click', openOptions);
  void render();
};
