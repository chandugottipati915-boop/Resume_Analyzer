/**
 * analyser.js
 * Sends document text + job description to Groq API (free tier)
 * and returns a structured match analysis.
 *
 * Free tier: generous limits, no credit card needed.
 * Get your key at: https://console.groq.com
 */

const API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL   = 'llama-3.3-70b-versatile';

function getApiKey() {
  return localStorage.getItem('groq_api_key') || '';
}

/**
 * Analyse the match between a resume and a job description.
 * @param {string} resumeText - plain text of the resume/document
 * @param {string} jdText     - plain text of the job description
 * @returns {Promise<string>} - markdown-formatted analysis
 */
export async function analyseMatch(resumeText, jdText) {
  const API_KEY = getApiKey();
  if (!API_KEY) throw new Error('No API key set — paste your Groq API key in the top bar.');

  const prompt = buildPrompt(resumeText, jdText);

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1200,
      temperature: 0.4,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    const message = err?.error?.message || `API error ${response.status}`;
    throw new Error(message);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;

  if (!text) throw new Error('Empty response from Groq');

  return text;
}

/**
 * Build the analysis prompt
 */
function buildPrompt(resumeText, jdText) {
  return `You are an expert recruiter and career coach. Analyse how well the following resume matches the job description.

## Resume
${resumeText.slice(0, 4000)}

## Job Description
${jdText.slice(0, 3000)}

Please provide a structured analysis with these sections:

## Overall Match Score
Give a score out of 10 with a one-sentence verdict.

## Strengths
List 3–5 specific ways the resume aligns well with the role.

## Skill Gaps
List any required skills or experience mentioned in the JD that are missing or unclear in the resume.

## Recommendations
Give 2–3 concrete actions the candidate could take to strengthen their application (e.g. reword a bullet, add a project, highlight a skill).

## Keywords to Add
List specific keywords or phrases from the JD that should appear in the resume but don't.

Keep your response concise and actionable. Format in markdown.`;
}
