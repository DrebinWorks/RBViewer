// Kleine Bausteine für die Oberfläche.
export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'icon');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}

// Listenzeile: Überschrift, Unterzeile, rechts ein Zusatz und ein Pfeil.
export function cell(title, subtitle, detail) {
  const button = element('button', 'cell');
  button.type = 'button';
  const text = element('span', 'text');
  text.append(element('span', '', title));
  if (subtitle) text.append(element('span', 'muted', subtitle));
  button.append(text);
  if (detail) button.append(element('span', 'muted', detail));
  button.append(icon('forward'));
  return button;
}

export function iconButton(name, label, onclick, className = '') {
  const button = element('button', `plain ${className}`.trim());
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.append(icon(name));
  button.onclick = onclick;
  return button;
}

export function row(...children) {
  const item = element('li', 'item');
  item.append(...children);
  return item;
}
