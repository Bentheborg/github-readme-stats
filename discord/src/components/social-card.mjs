import { svg, cardSvg, text, thumbnail, picture, icon, smallIcon, anyText, truncate, wrapAny } from '../svg-utils.mjs';

const presence = {
  online: ['Online', '#23a55a'], idle: ['Idle', '#f0b232'], dnd: ['Do Not Disturb', '#f23f43'], offline: ['Offline', '#80848e'],
};

function surface(t, name, fill, title, description, content) {
  const [width, height] = t.dimensions.social;
  const box = `x="6.5" y="6.5" width="${width - 13}" height="${height - 13}" rx="8"`;
  return svg(t, t.dimensions.social, title, description,
    `<defs><clipPath id="${name}-card"><rect ${box}/></clipPath></defs><g clip-path="url(#${name}-card)"><rect ${box} fill="${fill}"/>${content}</g><rect ${box} fill="none" stroke="${t.border}"/>`);
}

function statusDot(status, surfaceColour) {
  const [, colour] = presence[status];
  const cutout = {
    online: '',
    idle: `<circle cx="73" cy="100" r="6" fill="${surfaceColour}"/>`,
    dnd: `<rect x="72.5" y="103" width="11" height="4" rx="2" fill="${surfaceColour}"/>`,
    offline: `<circle cx="78" cy="105" r="4" fill="${surfaceColour}"/>`,
  }[status];
  return `<circle cx="78" cy="105" r="13" fill="${surfaceColour}"/><circle cx="78" cy="105" r="8.5" fill="${colour}"/>${cutout}`;
}

function customStatusBubble(t, colours, value) {
  const lines = wrapAny(t, value, 11.5, 132, 3);
  const height = lines.length * 14 + 13;
  return `<circle cx="101" cy="80" r="3" fill="${colours.panel}"/><rect x="106" y="83" width="152" height="${height}" rx="9" fill="${colours.panel}"/>` +
    lines.map((line, index) => anyText(t, 116, 100 + index * 14, line, 11.5, colours.text)).join('');
}

function activityPanel(t, colours, activity) {
  const art = activity.image === null ?
    `<rect x="28" y="222" width="56" height="56" rx="6" fill="${colours.surface}"/>` + smallIcon(t, activity.kind === 'spotify' ? 'music' : 'development', 44, 238, 24) :
    picture(t, activity.image, 28, 222, 56, 56, 'activity-art', 6);
  const lines = [[activity.title, 13, colours.text, 'font-weight="600"'], ...activity.lines.map(line => [line, 11.5, colours.muted, ''])];
  return `<rect x="18" y="192" width="240" height="96" rx="8" fill="${colours.panel}"/>` +
    text(t, 28, 211, activity.heading, 11.5, colours.muted, 'font-weight="600"') + art +
    lines.map(([value, size, fill, extra], index) =>
      anyText(t, 94, 239 + index * 17, truncate(t, value, size, 154, extra), size, fill, extra)).join('');
}

export function discordCard(theme, data) {
  const t = { ...theme, bodyFont: 'manrope' };
  const colours = t.discord;
  const [statusLabel] = presence[data.status];
  return surface(t, 'discord', colours.surface, `${data.displayName} on Discord`,
    `@${data.username}. ${statusLabel}.${data.activity === null ? '' : ` ${data.activity.heading}: ${data.activity.title}.`}`,
    `<rect x="6" y="6" width="264" height="72" fill="${colours.banner}"/>` + icon(t, 'discord', 234, 18, 20) +
    `<circle cx="56" cy="82" r="42" fill="${colours.surface}"/>` + picture(t, data.avatar, 20, 46, 72, 72, 'avatar', 36) +
    statusDot(data.status, colours.surface) +
    (data.customStatus === null ? '' : customStatusBubble(t, colours, data.customStatus)) +
    anyText(t, 18, 163, truncate(t, data.displayName, 18, 236, 'font-weight="600"'), 18, colours.text, 'font-weight="600"') +
    text(t, 18, 180, `@${data.username} · ${statusLabel}`, 12, colours.muted) +
    (data.activity === null ?
      `<rect x="18" y="192" width="240" height="96" rx="8" fill="${colours.panel}"/>` + text(t, 138, 244, 'No activity right now', 12.5, colours.muted, 'text-anchor="middle"') :
      activityPanel(t, colours, data.activity)) +
    `<rect x="18" y="299" width="240" height="32" rx="7" fill="${colours.panel}"/>` +
    text(t, 29, 315, `Message @${data.username}`, 12, colours.muted, 'dominant-baseline="central"'));
}

export function youtubeCard(theme, channel, live) {
  const t = { ...theme, bodyFont: 'roboto', headingFont: 'roboto' };
  const colours = t.youtube;
  const weight = 'font-weight="600"';
  const { video } = channel;
  return surface(t, 'youtube', colours.surface, `${channel.name} on YouTube`,
    `${live.subscribers} subscribers. ${video.title}, ${live.views} views, ${live.age}.`,
    thumbnail(t, 'socials/youtube-banner.jpg', 18, 18, 240, 40, 'banner', 6) +
    thumbnail(t, 'socials/youtube-avatar.jpg', 18, 68, 46, 46, 'avatar', 23) +
    text(t, 74, 89, channel.name, 17, colours.text, weight) +
    text(t, 74, 106, `${channel.handle} · ${live.subscribers} subscribers`, 11, colours.muted) +
    `<rect x="18" y="124" width="240" height="28" rx="14" fill="${colours.button}"/>` +
    text(t, 138, 138, 'Subscribe', 12.5, colours.buttonText, `text-anchor="middle" dominant-baseline="central" ${weight}`) +
    thumbnail(t, 'socials/youtube-collaboration.jpg', 18, 162, 240, 135, 'video', 8) +
    `<rect x="225" y="276" width="28" height="16" rx="4" fill="#0c0c0c" fill-opacity=".8"/>` +
    text(t, 239, 284, video.duration, 11, '#fdfdfd', 'text-anchor="middle" dominant-baseline="central"') +
    text(t, 18, 316, truncate(t, video.title, 13, 240, weight), 13, colours.text, weight) +
    text(t, 18, 333, truncate(t, `${video.channel} · ${live.views} views · ${live.age}`, 11, 240), 11, colours.muted));
}

export function linkedinCard(t) {
  return cardSvg(t, t.dimensions.social, 'LinkedIn', 'Soon.',
    icon(t, 'linkedin', 120, 134, 36) +
    text(t, 138, 201, 'LinkedIn', 17, t.text, 'font-weight="600" text-anchor="middle"') +
    text(t, 138, 222, 'Soon', 13, t.muted, 'text-anchor="middle"'));
}
