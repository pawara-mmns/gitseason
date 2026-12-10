import { chartMarkdown, chartPath, hasPublishedChart, normalizeUsername } from './chart-links.js';
import { themes } from './theme-catalog.js';
import { renderThemePreview } from './theme-preview.js';

const form = document.querySelector('#lookup');
const input = document.querySelector('#username');
const lookupStatus = document.querySelector('#lookup-status');
const preview = document.querySelector('#preview');
const previewTitle = document.querySelector('#preview-title');
const themePicker = document.querySelector('#preview-theme');
const themeStatus = document.querySelector('#theme-status');
const image = document.querySelector('#chart');
const svgLink = document.querySelector('#svg-link');
const markdown = document.querySelector('#markdown');
const copyButton = document.querySelector('#copy');
const copyStatus = document.querySelector('#copy-status');
const registration = document.querySelector('#registration');
const registrationDetail = document.querySelector('#registration-detail');
let pending;
let activeChart;
let previewObjectUrl;

for (const [id, theme] of Object.entries(themes)) {
  themePicker.add(new Option(theme.name, id));
}

function releasePreview() {
  if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
  previewObjectUrl = undefined;
}

function showAutomaticChart(chart) {
  image.src = chart.url;
  image.alt = chart.alt;
  releasePreview();
}

function clearResult() {
  pending?.abort();
  activeChart = undefined;
  releasePreview();
  themePicker.value = 'auto';
  themeStatus.textContent = '';
  input.removeAttribute('aria-invalid');
  lookupStatus.textContent = '';
  copyStatus.textContent = '';
  preview.hidden = true;
  registration.hidden = true;
}

async function previewChart() {
  clearResult();

  let username;
  try {
    username = normalizeUsername(input.value.trim().replace(/^@/, ''));
  } catch (error) {
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    lookupStatus.textContent = error.message;
    return;
  }

  const url = new URL(chartPath(username), window.location.href).href;
  const controller = new AbortController();
  pending = controller;
  lookupStatus.textContent = `Checking the chart for @${username}…`;

  try {
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]);
    const published = await hasPublishedChart(url, { signal });
    if (controller.signal.aborted) return;

    if (published) {
      activeChart = { url, alt: `GitHub contribution calendar for ${username}`, signal: controller.signal };
      previewTitle.textContent = `Chart preview for @${username}`;
      showAutomaticChart(activeChart);
      svgLink.href = url;
      markdown.value = chartMarkdown(username, url);
      preview.hidden = false;
      lookupStatus.textContent = '';
    } else {
      registrationDetail.textContent = `Use the GitHub account for @${username} to register. If you already registered, check your issue for the published link.`;
      registration.hidden = false;
      lookupStatus.textContent = `No published chart for @${username}.`;
    }
  } catch {
    if (!controller.signal.aborted) lookupStatus.textContent = 'Could not check for a chart. Try again.';
  }
}

async function fetchThemeSource(chart) {
  const signal = AbortSignal.any([chart.signal, AbortSignal.timeout(10_000)]);
  const response = await fetch(chart.url, { cache: 'no-store', signal });
  if (!response.ok) throw new Error('Could not load the chart SVG.');
  return response.text();
}

async function updateThemePreview() {
  const chart = activeChart;
  if (!chart) return;

  const selected = themePicker.value;
  themeStatus.textContent = '';
  if (selected === 'auto') {
    showAutomaticChart(chart);
    return;
  }

  const theme = themes[selected];
  themeStatus.textContent = `Loading the ${theme.name} preview…`;
  const selectionIsCurrent = () => activeChart === chart && themePicker.value === selected;

  try {
    chart.source ??= fetchThemeSource(chart);
    const source = await chart.source;
    if (!selectionIsCurrent()) return;

    const svg = renderThemePreview(source, theme);
    if (svg === null) {
      themePicker.value = 'auto';
      showAutomaticChart(chart);
      themeStatus.textContent = 'Theme previews will be available after this chart refreshes.';
      return;
    }

    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    image.src = url;
    image.alt = `${chart.alt} · ${theme.name} preview`;
    releasePreview();
    previewObjectUrl = url;
    themeStatus.textContent = '';
  } catch {
    chart.source = undefined;
    if (!selectionIsCurrent()) return;

    themePicker.value = 'auto';
    showAutomaticChart(chart);
    themeStatus.textContent = 'Could not preview that theme. Try again.';
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  void previewChart();
});

input.addEventListener('input', clearResult);
themePicker.addEventListener('change', () => void updateThemePreview());

copyButton.addEventListener('click', async () => {
  const value = markdown.value;
  try {
    await navigator.clipboard.writeText(value);
    if (!preview.hidden && markdown.value === value) copyStatus.textContent = 'Markdown copied.';
  } catch {
    if (preview.hidden || markdown.value !== value) return;
    markdown.focus();
    markdown.select();
    copyStatus.textContent = 'Markdown selected. Press Ctrl+C or Command+C to copy it.';
  }
});

void previewChart();
