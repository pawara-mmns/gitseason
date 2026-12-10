export function renderThemePreview(source, theme) {
  const document = new DOMParser().parseFromString(source, 'image/svg+xml');
  const svg = document.documentElement;
  if (svg.localName !== 'svg' || document.querySelector('parsererror')) {
    throw new Error('Chart SVG could not be read.');
  }
  if (svg.getAttribute('data-gitseason-theme') !== '1') return null;

  for (const attribute of ['fill', 'stroke', 'stop-color']) {
    const roleAttribute = `data-theme-${attribute}`;
    for (const element of svg.querySelectorAll(`[${roleAttribute}]`)) {
      const role = element.getAttribute(roleAttribute);
      element.setAttribute(attribute, theme[role]);
    }
  }

  for (const cell of svg.querySelectorAll('[data-level]')) {
    cell.setAttribute('fill', theme.levels[Number(cell.getAttribute('data-level'))]);
  }

  svg.querySelector('[data-theme-icon]').setAttribute('d', theme.icon);
  svg.querySelector('[data-theme-label]').textContent = `GitSeason · ${theme.name}`;
  const description = svg.querySelector('#description');
  description.textContent = description.textContent.replace(/[^.]+ theme\.$/, ` ${theme.name} theme.`);

  return new XMLSerializer().serializeToString(svg);
}
