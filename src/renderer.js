/**
 * renderer.js
 * Renders parsed file content into the left panel.
 */

/**
 * Render file result into the target container element.
 * @param {Object} fileResult - from fileHandler.readFile()
 * @param {HTMLElement} container - the panel-body div
 */
export function renderDocument(fileResult, container) {
  container.innerHTML = '';

  if (fileResult.type === 'text') {
    renderText(fileResult.content, container);
  } else if (fileResult.type === 'html') {
    renderHtml(fileResult.content, container);
  } else if (fileResult.type === 'pdf-pages') {
    renderPdfPages(fileResult.content, container);
  }
}

/**
 * Render plain text (monospaced, pre-wrap)
 */
function renderText(text, container) {
  const pre = document.createElement('pre');
  pre.className = 'doc-text';
  pre.textContent = text;
  container.appendChild(pre);
}

/**
 * Render HTML (from .docx conversion)
 */
function renderHtml(html, container) {
  const div = document.createElement('div');
  div.className = 'doc-html';
  div.innerHTML = html;
  container.appendChild(div);
}

/**
 * Render PDF canvases stacked vertically
 */
function renderPdfPages(canvases, container) {
  const wrap = document.createElement('div');
  wrap.className = 'pdf-canvas-wrap';
  canvases.forEach(canvas => wrap.appendChild(canvas));
  container.appendChild(wrap);
}

/**
 * Show the upload zone again (used when clearing the document)
 */
export function renderUploadZone(container) {
  container.innerHTML = `
    <label class="upload-zone" id="upload-zone" for="file-input">
      <input type="file" id="file-input" accept=".txt,.md,.pdf,.docx" />
      <div class="upload-icon">
        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="8" y="4" width="32" height="40" rx="4" stroke="currentColor" stroke-width="1.5"/>
          <path d="M16 18h16M16 25h16M16 32h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </div>
      <p class="upload-title">Drop your resume here</p>
      <p class="upload-sub">or <span class="upload-link">browse files</span></p>
      <p class="upload-types">.txt · .md · .pdf · .docx</p>
    </label>
  `;
}