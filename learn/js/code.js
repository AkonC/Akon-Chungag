// Code shown in lessons: escaping and a small syntax highlighter for Python and C++.
// No DOM here, so the tests can check that code always comes out as literal text.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

const KEYWORDS = {
  python: new Set(['and', 'as', 'break', 'continue', 'def', 'elif', 'else', 'False', 'for', 'if', 'import', 'in',
    'is', 'None', 'not', 'or', 'pass', 'return', 'True', 'while', 'from', 'with', 'lambda']),
  cpp: new Set(['bool', 'break', 'char', 'const', 'continue', 'double', 'else', 'false', 'float', 'for', 'if',
    'int', 'long', 'namespace', 'return', 'string', 'true', 'using', 'void', 'while', 'auto']),
};

// One token at a time: a comment, a string, a #directive (C++), a number, a word, or anything else.
const TOKENS = {
  python: /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b)|([A-Za-z_]\w*)|([\s\S])/g,
  cpp: /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b)|([A-Za-z_]\w*)|(^[ \t]*#\w+)|([\s\S])/gm,
};

export function highlight(src, lang) {
  const kw = KEYWORDS[lang] ?? new Set();
  const re = TOKENS[lang] ?? /([\s\S])/g;
  let html = '';
  for (const m of String(src).matchAll(re)) {
    const [tok] = m;
    const span = (cls) => `<span class="tok-${cls}">${escapeHtml(tok)}</span>`;
    if (m[1] !== undefined) html += span('com');
    else if (m[2] !== undefined) html += span('str');
    else if (m[3] !== undefined) html += span('num');
    else if (m[4] !== undefined) html += kw.has(tok) ? span('kw') : escapeHtml(tok);
    else if (lang === 'cpp' && m[5] !== undefined) html += span('pre');
    else html += escapeHtml(tok);
  }
  return html;
}
