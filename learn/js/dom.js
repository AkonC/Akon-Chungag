// Tiny element builder shared by the screens.
// The `html` attribute sets innerHTML: use it only for authored lesson content, never user input.
export function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'html') node.innerHTML = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v === true) node.setAttribute(k, '');
    else if (v !== false && v != null) node.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null && c !== false) node.append(c);
  return node;
}

// Slider and readout labels are plain text, where "R_L" means R with a subscript L. The parts
// alternate: plain text at even indices, a subscript at odd ones ("load R_L" → ['load R', 'L', '']).
export const subscriptParts = (label) => String(label).split(/_([A-Za-z0-9]+)/);
export const spokenLabel = (label) => String(label).replace(/_/g, ' ');
// The label as nodes: its subscripts in <sub>.
export const labelNodes = (label) => subscriptParts(label).map((p, i) => (i % 2 ? h('sub', {}, p) : p));
