/**
 * main.js
 * Entry point — wires up all event listeners and coordinates
 * fileHandler, renderer, and analyser.
 */

import { readFile, getPlainText } from './fileHandler.js';
import { renderDocument, renderUploadZone } from './renderer.js';
import { analyseMatch } from './analyser.js';

// ── State ────────────────────────────────────────
let currentFileResult = null;   // holds parsed file data
let jdText = '';                 // current JD content

// ── API Key ───────────────────────────────────────
const apiKeyInput  = document.getElementById('api-key-input');
const apiKeyStatus = document.getElementById('api-key-status');

// Load saved key on start
if (localStorage.getItem('groq_api_key')) {
  apiKeyInput.value = localStorage.getItem('groq_api_key');
  apiKeyStatus.textContent = '✓';
  apiKeyStatus.style.color = '#7dd4a8';
}

apiKeyInput.addEventListener('input', () => {
  const key = apiKeyInput.value.trim();
  if (key) {
    localStorage.setItem('groq_api_key', key);
    apiKeyStatus.textContent = '✓';
    apiKeyStatus.style.color = '#7dd4a8';
  } else {
    localStorage.removeItem('groq_api_key');
    apiKeyStatus.textContent = '';
  }
});

// ── DOM refs ─────────────────────────────────────
const fileInput        = document.getElementById('file-input');
const leftBody         = document.getElementById('left-body');
const fileName         = document.getElementById('file-name');
const btnClearDoc      = document.getElementById('btn-clear-doc');
const jdInput          = document.getElementById('jd-input');
const wordCountEl      = document.getElementById('word-count');
const btnClearJd       = document.getElementById('btn-clear-jd');
const analyseStatus    = document.getElementById('analyse-status');
const btnAnalyse       = document.getElementById('btn-analyse');
const resultsOverlay   = document.getElementById('results-overlay');
const resultsBody      = document.getElementById('results-body');
const btnCloseResults  = document.getElementById('btn-close-results');

// ── File upload: click ────────────────────────────
fileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (file) await loadFile(file);
});

// ── File upload: drag & drop ──────────────────────
leftBody.addEventListener('dragover', (e) => {
  e.preventDefault();
  leftBody.querySelector('.upload-zone')?.classList.add('drag-over');
});

leftBody.addEventListener('dragleave', () => {
  leftBody.querySelector('.upload-zone')?.classList.remove('drag-over');
});

leftBody.addEventListener('drop', async (e) => {
  e.preventDefault();
  leftBody.querySelector('.upload-zone')?.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) await loadFile(file);
});

// ── Load and render a file ────────────────────────
async function loadFile(file) {
  try {
    btnAnalyse.disabled = true;
    analyseStatus.textContent = 'Reading file…';

    currentFileResult = await readFile(file);

    renderDocument(currentFileResult, leftBody);
    fileName.textContent = file.name;
    btnClearDoc.style.display = 'block';

    updateAnalyseState();
  } catch (err) {
    showError(leftBody, err.message);
    analyseStatus.textContent = 'Error reading file — try another format';
  }
}

// ── Clear document ────────────────────────────────
btnClearDoc.addEventListener('click', () => {
  currentFileResult = null;
  fileName.textContent = '';
  btnClearDoc.style.display = 'none';
  renderUploadZone(leftBody);

  // Re-attach file input listener after re-render
  const newInput = document.getElementById('file-input');
  if (newInput) newInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) await loadFile(file);
  });

  updateAnalyseState();
});

// ── JD textarea ───────────────────────────────────
jdInput.addEventListener('input', () => {
  jdText = jdInput.value;
  const words = jdText.trim() ? jdText.trim().split(/\s+/).length : 0;
  wordCountEl.textContent = `${words} word${words !== 1 ? 's' : ''}`;
  updateAnalyseState();
});

// ── Clear JD ──────────────────────────────────────
btnClearJd.addEventListener('click', () => {
  jdInput.value = '';
  jdText = '';
  wordCountEl.textContent = '0 words';
  updateAnalyseState();
});

// ── Analyse button state ──────────────────────────
function updateAnalyseState() {
  const hasDoc = !!currentFileResult;
  const hasJd  = jdText.trim().length > 20;

  btnAnalyse.disabled = !(hasDoc && hasJd);

  if (!hasDoc && !hasJd) {
    analyseStatus.textContent = 'Add a document and job description to analyse the match';
  } else if (!hasDoc) {
    analyseStatus.textContent = 'Upload a document to continue';
  } else if (!hasJd) {
    analyseStatus.textContent = 'Paste a job description to continue';
  } else {
    analyseStatus.textContent = 'Ready — click Analyse Match to see results';
  }
}

// ── Run analysis ──────────────────────────────────
btnAnalyse.addEventListener('click', async () => {
  if (!currentFileResult || !jdText.trim()) return;

  resultsBody.innerHTML = '<div class="loading-dots"><span></span><span></span><span></span></div>';
  resultsOverlay.style.display = 'flex';

  try {
    const resumeText = getPlainText(currentFileResult);
    const markdown   = await analyseMatch(resumeText, jdText);
    resultsBody.innerHTML = renderMarkdown(markdown);
  } catch (err) {
    resultsBody.innerHTML = `<p style="color:#c0392b">Error: ${err.message}</p>
      <p style="margin-top:8px;font-size:12px;color:#888">
        Make sure your API key is set correctly in <code>src/analyser.js</code>.
      </p>`;
  }
});

// ── Close results ─────────────────────────────────
btnCloseResults.addEventListener('click', () => {
  resultsOverlay.style.display = 'none';
});

resultsOverlay.addEventListener('click', (e) => {
  if (e.target === resultsOverlay) resultsOverlay.style.display = 'none';
});

// ── Simple markdown → HTML renderer ──────────────
function renderMarkdown(md) {
  return md
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>[\s\S]+?<\/li>)/g, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hul])(.+)$/gm, '<p>$1</p>')
    .replace(/<p><\/p>/g, '')
    .replace(/<p>(<[hul])/g, '$1')
    .replace(/(<\/[hul][^>]*>)<\/p>/g, '$1');
}

// ── Error display ─────────────────────────────────
function showError(container, message) {
  container.innerHTML = `
    <div style="padding:24px;color:#c0392b;font-size:13px;">
      <strong>Could not read file</strong><br>
      ${message}
    </div>
  `;
}