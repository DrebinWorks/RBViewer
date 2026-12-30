// Hält den Bildschirm an, solange ein Stück geöffnet ist (Screen Wake Lock).
// In der App vom Home-Bildschirm wirkt das erst ab iPadOS 18.4.
let active = false; // Stückansicht offen
let lock = null;
let pending = false;

export const awakeEnabled = () => localStorage.getItem('awake') !== '0';

export function setAwakeEnabled(value) {
  localStorage.setItem('awake', value ? '1' : '0');
  sync();
}

export function keepAwake(value) {
  active = value;
  sync();
}

async function sync() {
  const wanted = () => active && awakeEnabled() && document.visibilityState === 'visible';
  if (!navigator.wakeLock || pending) return;
  pending = true;
  try {
    if (wanted() && (!lock || lock.released)) lock = await navigator.wakeLock.request('screen');
    if (!wanted() && lock) {
      const old = lock;
      lock = null;
      await old.release();
    }
  } catch {
    lock = null; // Vom System abgelehnt, z. B. im Stromsparmodus.
  }
  pending = false;
}

// Das System gibt die Sperre beim Wechsel in den Hintergrund frei.
document.addEventListener('visibilitychange', sync);
// Ein weiterer Versuch beim Tippen, falls die erste Anfrage abgelehnt wurde.
document.getElementById('viewer').addEventListener('pointerup', sync);
