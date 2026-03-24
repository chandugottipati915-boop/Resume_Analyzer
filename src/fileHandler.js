/**
 * fileHandler.js
 * Reads a File object and returns its content.
 * Supports: .txt, .md, .pdf, .docx
 */

/**
 * Main entry point. Returns { type, content } where:
 *   type    = 'text' | 'html' | 'pdf-pages'
 *   content = string (text/html) or array of canvas elements (pdf)
 */
export async function readFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();

  if (ext === 'txt' || ext === 'md') {
    return readTextFile(file);
  }

  if (ext === 'pdf') {
    return readPdfFile(file);
  }

  if (ext === 'docx') {
    return readDocxFile(file);
  }

  throw new Error(`Unsupported file type: .${ext}`);
}

/**
 * Read plain text or markdown files
 */
function readTextFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve({ type: 'text', content: e.target.result });
    reader.onerror = () => reject(new Error('Failed to read text file'));
    reader.readAsText(file);
  });
}

/**
 * Read PDF files using pdf.js (loaded via CDN in index.html)
 * Returns an array of rendered canvas elements, one per page.
 */
async function readPdfFile(file) {
  const pdfjsLib = window['pdfjs-dist/build/pdf'];
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const canvases = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.5 });

    const canvas = document.createElement('canvas');
    canvas.width  = viewport.width;
    canvas.height = viewport.height;

    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;

    canvases.push(canvas);
  }

  // Also extract text for the AI analysis
  const textContent = await extractPdfText(pdf);

  return { type: 'pdf-pages', content: canvases, text: textContent };
}

/**
 * Extract raw text from a PDF (for sending to the AI)
 */
async function extractPdfText(pdf) {
  let fullText = '';
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const tokenised = await page.getTextContent();
    const pageText = tokenised.items.map(item => item.str).join(' ');
    fullText += pageText + '\n\n';
  }
  return fullText;
}

/**
 * Read .docx files using mammoth.js (loaded via CDN in index.html)
 * Returns HTML so formatting (headings, bold, lists) is preserved.
 */
async function readDocxFile(file) {
  const arrayBuffer = await file.arrayBuffer();

  const result = await mammoth.convertToHtml({ arrayBuffer });

  // Also grab plain text for the AI
  const plainResult = await mammoth.extractRawText({ arrayBuffer });

  return {
    type: 'html',
    content: result.value,
    text: plainResult.value,
  };
}

/**
 * Get plain text from a file result (for sending to the AI analyser)
 */
export function getPlainText(fileResult) {
  if (fileResult.type === 'text')      return fileResult.content;
  if (fileResult.type === 'html')      return fileResult.text || fileResult.content.replace(/<[^>]+>/g, ' ');
  if (fileResult.type === 'pdf-pages') return fileResult.text || '';
  return '';
}