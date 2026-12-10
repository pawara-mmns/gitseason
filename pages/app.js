import { chartMarkdown, chartPath, hasPublishedChart, normalizeUsername } from './chart-links.js';

const form = document.querySelector('#lookup');
const input = document.querySelector('#username');
const lookupStatus = document.querySelector('#lookup-status');
const preview = document.querySelector('#preview');
const previewTitle = document.querySelector('#preview-title');
const image = document.querySelector('#chart');
const svgLink = document.querySelector('#svg-link');
const markdown = document.querySelector('#markdown');
const copyButton = document.querySelector('#copy');
const copyStatus = document.querySelector('#copy-status');
const registration = document.querySelector('#registration');
const registrationDetail = document.querySelector('#registration-detail');
let pending;

function clearResult() {
  pending?.abort();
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
      previewTitle.textContent = `Chart preview for @${username}`;
      image.alt = `GitHub contribution calendar for ${username}`;
      image.src = url;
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

form.addEventListener('submit', (event) => {
  event.preventDefault();
  void previewChart();
});

input.addEventListener('input', clearResult);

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
