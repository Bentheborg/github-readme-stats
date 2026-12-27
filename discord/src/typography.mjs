import { readFileSync } from 'node:fs';

const fonts = JSON.parse(readFileSync(new URL('../assets/fonts/outlines.json', import.meta.url), 'utf8'));

// Bounds include quadratic extrema from the same checked-in glyph paths.
const glyphBounds = JSON.parse(readFileSync(new URL('../assets/fonts/glyph-bounds.json', import.meta.url), 'utf8'));

function fontFor(t, size, extra) {
  const weight = Number(extra.match(/font-weight="(\d+)"/)?.[1] ?? 400);
  const family = size >= 40 || weight >= 600 ? t.headingFont : t.bodyFont;
  return { family, key: `${family}-${weight >= 600 ? 600 : 400}` };
}

export function hasGlyphs(t, value, size, extra) {
  const { glyphs } = fonts[fontFor(t, size, extra).key];
  return Array.from(value).every(character => Object.hasOwn(glyphs, character));
}

export function fontLayout(t, x, y, value, size, fill, extra, escape) {
  const { family, key } = fontFor(t, size, extra);
  const font = fonts[key];
  const scale = size / font.units;
  const spacing = Number(extra.match(/letter-spacing="([^"]+)"/)?.[1] ?? 0) / scale;
  const tabular = /^[\d,.%]+$/.test(value);
  const digitWidth = Math.max(...'0123456789'.split('').map(c => font.glyphs[c].w));
  let advance = 0;
  let left = Infinity;
  let bottom = Infinity;
  let right = -Infinity;
  let top = -Infinity;
  const glyphs = Array.from(value).map((character, index) => {
    const glyph = font.glyphs[character];
    if (!glyph) {
      throw new Error(`Missing ${family} glyph: ${character}`);
    }
    const digit = tabular && /\d/.test(character);
    advance += tabular ? 0 : (font.kern[value[index - 1] + character] ?? 0);
    const position = advance + (digit ? (digitWidth - glyph.w) / 2 : 0);
    const bounds = glyphBounds[key][character];
    if (bounds !== null) {
      left = Math.min(left, position + bounds[0]);
      bottom = Math.min(bottom, bounds[1]);
      right = Math.max(right, position + bounds[2]);
      top = Math.max(top, bounds[3]);
    }
    advance += (digit ? digitWidth : glyph.w) + spacing;
    return `<use href="#font-${key}-${character.codePointAt(0).toString(16)}" x="${position.toFixed(2)}"/>`;
  }).join('');
  const width = (advance - (value.length ? spacing : 0)) * scale;
  const anchor = extra.includes('text-anchor="end"') ? width : extra.includes('text-anchor="middle"') ? width / 2 : 0;
  const baseline = y + (extra.includes('dominant-baseline="central"') ? font.cap * scale / 2 : 0);
  const bounds = left === Infinity ? { x: x - anchor, y: baseline, width: 0, height: 0 } : {
    x: x - anchor + left * scale, y: baseline - top * scale,
    width: (right - left) * scale, height: (top - bottom) * scale,
  };
  return { width, bounds, markup: `<g role="img" aria-label="${escape(value)}" data-text="${escape(value)}" data-font="${key}" fill="${fill}" transform="translate(${(x - anchor).toFixed(3)} ${baseline.toFixed(3)}) scale(${scale} ${-scale})">${glyphs}</g>` };
}

export function fontDefinitions(content) {
  const ids = new Set([...content.matchAll(/href="#(font-([^"]+)-(\w+))"/g)].map(match => match[1]));
  return '<defs>' + [...ids].map(id => {
    const [, key, code] = id.match(/^font-(.+)-(\w+)$/);
    return `<path id="${id}" d="${fonts[key].glyphs[String.fromCodePoint(parseInt(code, 16))].d}"/>`;
  }).join('') + '</defs>';
}
