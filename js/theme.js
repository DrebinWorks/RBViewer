// Hell/Dunkel: Einstellung "auto", "light" oder "dark". Die Notenseite lässt sich getrennt umschalten.
const root = document.documentElement;
const system = matchMedia('(prefers-color-scheme: dark)');

export const themeSetting = () => localStorage.getItem('theme') || 'auto';
const isDark = () => (themeSetting() === 'auto' ? system.matches : themeSetting() === 'dark');
const inverted = () => {
  const stored = localStorage.getItem('invert');
  return stored === null ? isDark() : stored === '1';
};

export function applyTheme() {
  root.dataset.theme = themeSetting();
  root.classList.toggle('invert', inverted());
  document.getElementById('invert').setAttribute('aria-pressed', inverted());
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
}

export function setTheme(value) {
  localStorage.setItem('theme', value);
  applyTheme();
}

// Entspricht die Wahl wieder dem App-Modus, folgt die Seite ihm erneut.
export function toggleInvert() {
  const next = !inverted();
  if (next === isDark()) localStorage.removeItem('invert');
  else localStorage.setItem('invert', next ? '1' : '0');
  applyTheme();
}

system.addEventListener('change', applyTheme);
