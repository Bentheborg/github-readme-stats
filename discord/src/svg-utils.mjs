import { readFileSync } from 'node:fs';
import { fontLayout, fontDefinitions, hasGlyphs } from './typography.mjs';

export function escape(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[character]);
}

export function text(t, x, y, value, size = t.type.body, fill = t.text, extra = '') {
  return fontLayout(t, x, y, String(value), size, fill, extra, escape).markup;
}

export function rule(t, x1, y, x2) {
  return `<path d="M${x1} ${y}H${x2}" stroke="${t.rule}" stroke-width="${t.stroke}"/>`;
}

export function svg(t, dimensions, title, description, content) {
  const [width, height] = dimensions;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description">
<title id="title">${escape(title)}</title>
<desc id="description">${escape(description)}</desc>
${fontDefinitions(content)}${content}
</svg>\n`;
}

export function cardSurface(t, dimensions, dashed = false) {
  const [width, height] = dimensions;
  const { gutter, radius } = t.card;
  return `<rect x="${gutter + .5}" y="${gutter + .5}" width="${width - gutter * 2 - 1}" height="${height - gutter * 2 - 1}" rx="${radius}" fill="${t.surface}" fill-opacity="${t.card.surfaceOpacity}" stroke="${t.border}" stroke-width="1" ${dashed ? 'stroke-dasharray="5 5"' : ''}/>`;
}

export function cardSvg(t, dimensions, title, description, content) {
  return svg(t, dimensions, title, description, cardSurface(t, dimensions) + content);
}

export function imageData(path) {
  return 'data:image/jpeg;base64,' + readFileSync(new URL(`../assets/${path}`, import.meta.url)).toString('base64');
}

export function thumbnail(t, path, x, y, width, height, id, radius) {
  return picture(t, imageData(path), x, y, width, height, id, radius);
}

export function picture(t, uri, x, y, width, height, id = 'thumbnail', radius = t.projectCard.thumbnailRadius) {
  return `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}"/></clipPath></defs>
    <image x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})" href="${uri}"/>`;
}

const monochromeIcons = new Set(['cplusplus', 'lua', 'typescript', 'javascript', 'python', 'csharp', 'go', 'bash']);

export function icon(t, name, x, y, size, tone = 'muted', prefix = name) {
  const monochrome = monochromeIcons.has(name);
  let source = readFileSync(new URL(`../assets/icons/${monochrome ? 'monochrome/' : ''}${name}.svg`, import.meta.url), 'utf8');
  source = source.replace(/id="([^"]+)"/g, `id="${prefix}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${prefix}-$1)`)
    .replace(/((?:xlink:)?href)="#([^"]+)"/g, `$1="#${prefix}-$2"`);
  const opticalSize = size * (t.icons.opticalScale[name] ?? 1);
  const inset = (size - opticalSize) / 2;
  source = source.replace('<svg ', `<svg x="${inset}" y="${inset}" width="${opticalSize}" height="${opticalSize}" `);
  if (monochrome) {
    return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" overflow="visible">${source.replaceAll('currentColor', t[tone])}</svg>`;
  }
  const curve = ['R', 'G', 'B'].map(channel => `<feFunc${channel} type="table" tableValues="${t.icons.contrast}"/>`).join('');
  // Inverted luminance preserves original paths, gradients, alpha and white negative spaces.
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" overflow="visible">
    <defs><filter id="${prefix}-ink" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
    <feColorMatrix values="-.2126 -.7152 -.0722 0 1 -.2126 -.7152 -.0722 0 1 -.2126 -.7152 -.0722 0 1 0 0 0 1 0"/>
    <feComponentTransfer>${curve}</feComponentTransfer></filter>
    <mask id="${prefix}-mask" maskUnits="userSpaceOnUse" x="${-size / 2}" y="${-size / 2}" width="${size * 2}" height="${size * 2}" mask-type="luminance">
    <g filter="url(#${prefix}-ink)">${source}</g></mask></defs>
    <rect x="${-size / 2}" y="${-size / 2}" width="${size * 2}" height="${size * 2}" fill="${t[tone]}" mask="url(#${prefix}-mask)"/>
  </svg>`;
}

export function measureText(value, fontSize, t, extra = '') {
  return fontLayout(t, 0, 0, String(value), fontSize, t.text, extra, escape).width;
}

export function textBounds(value, fontSize, t, extra = '') {
  return fontLayout(t, 0, 0, String(value), fontSize, t.text, extra, escape).bounds;
}

export function outlineLabel(t, x, y, value, fontSize, iconName = null, tone = 'muted') {
  const { paddingX, paddingY, iconSize, iconGap, radius } = t.labels;
  const iconWidth = iconName === null ? 0 : iconSize + iconGap;
  const extra = iconName === null ? '' : 'font-weight="600"';
  const bounds = textBounds(value, fontSize, t, extra);
  const width = Math.ceil(bounds.width) + paddingX * 2 + iconWidth;
  const height = Math.ceil(Math.max(fontSize * 1.25, iconName === null ? 0 : iconSize) + paddingY * 2);
  const color = t[tone];
  return {
    width, height,
    markup: `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="none" stroke="${color}" stroke-width="${t.stroke}" stroke-opacity="${iconName === null ? .42 : .7}"/>` +
      (iconName === null ? '' : smallIcon(t, iconName, x + paddingX, y + (height - iconSize) / 2, iconSize, tone)) +
      text(t, x + paddingX + iconWidth - bounds.x, y + height / 2, value, fontSize, color, `${extra} dominant-baseline="central"`),
  };
}

export function smallIcon(t, name, x, y, size = 16, tone = 'muted') {
  if (name === 'github') {
    return icon(t, 'github', x, y, size, tone);
  }
  const color = t[tone];
  const paths = {
    lock: '<rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/>',
    development: '<path d="m5 4-4 4 4 4m6-8 4 4-4 4M9 2 7 14"/>',
    music: '<path d="M6 12V3l8-2v9M6 5l8-2"/><circle cx="3.5" cy="12.5" r="2.5"/><circle cx="11.5" cy="10.5" r="2.5"/>',
  };
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="${color}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}

export function wrapText(t, value, fontSize, width) {
  return value.split(' ').reduce((lines, word) => {
    const candidate = lines.length === 0 ? word : `${lines.at(-1)} ${word}`;
    if (lines.length === 0 || measureText(candidate, fontSize, t) > width) {
      return [...lines, word];
    }
    return [...lines.slice(0, -1), candidate];
  }, []);
}

export function truncate(t, value, fontSize, width, extra = '') {
  const characters = Array.from(value);
  while (characters.length > 0 && measureAny(characters.join(''), fontSize, t, extra) > width) {
    characters.pop();
  }
  const shortened = characters.join('');
  return shortened === value ? value : `${Array.from(shortened).slice(0, -2).join('').trimEnd()}...`;
}

function measureAny(value, fontSize, t, extra) {
  return hasGlyphs(t, value, fontSize, extra) ? measureText(value, fontSize, t, extra) : Array.from(value).length * fontSize * .62;
}

export function anyText(t, x, y, value, size, fill, extra = '') {
  return hasGlyphs(t, value, size, extra) ? text(t, x, y, value, size, fill, extra) :
    `<text x="${x}" y="${y}" font-family="${escape(t.font)}" font-size="${size}" fill="${fill}" ${extra}>${escape(value)}</text>`;
}

export function wrapAny(t, value, fontSize, width, maximum) {
  const lines = [];
  for (const word of value.split(/\s+/)) {
    const candidate = lines.length === 0 ? word : `${lines.at(-1)} ${word}`;
    if (lines.length === 0 || measureAny(candidate, fontSize, t, '') > width) {
      lines.push(word);
    } else {
      lines[lines.length - 1] = candidate;
    }
  }
  return lines.length <= maximum ? lines.map(line => truncate(t, line, fontSize, width)) :
    [...lines.slice(0, maximum - 1), truncate(t, `${lines[maximum - 1]} ...`, fontSize, width)];
}
