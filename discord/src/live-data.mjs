async function request(url, headers = {}) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) {
    throw new Error(`${new URL(url).host} returned ${response.status}`);
  }
  return response;
}

async function embedImage(url) {
  const response = await request(url);
  const type = response.headers.get('content-type');
  if (!/^image\/(png|jpeg|webp)$/.test(type)) {
    throw new Error(`${new URL(url).host} returned ${type} instead of an image`);
  }
  return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString('base64')}`;
}

export function activityImageUrl({ application_id: applicationId, assets }) {
  const image = assets?.large_image;
  if (!image) {
    return null;
  }
  if (image.startsWith('mp:')) {
    return `https://media.discordapp.net/${image.slice(3)}`;
  }
  return `https://cdn.discordapp.com/app-assets/${applicationId}/${image}.png`;
}

export function currentActivity(data) {
  if (data.listening_to_spotify) {
    const { song, artist, album, album_art_url: art } = data.spotify;
    return {
      kind: 'spotify', heading: 'Listening to Spotify', title: song, lines: [`by ${artist.replaceAll(';', ',')}`, `on ${album}`],
      imageUrl: art.replace('ab67616d0000b273', 'ab67616d00001e02'),
    };
  }
  const headings = { 0: 'Playing', 1: 'Streaming', 2: 'Listening to', 3: 'Watching', 5: 'Competing in' };
  const activity = data.activities.find(({ type }) => Object.hasOwn(headings, type));
  return activity === undefined ? null : {
    kind: 'activity', heading: headings[activity.type], title: activity.name,
    lines: [activity.details, activity.state].filter(Boolean), imageUrl: activityImageUrl(activity),
  };
}

export async function readDiscord(id) {
  const { data } = await (await request(`https://api.lanyard.rest/v1/users/${id}`)).json();
  const { avatar, username, display_name: displayName } = data.discord_user;
  const activity = currentActivity(data);
  const custom = data.activities.find(({ type }) => type === 4);
  const [avatarImage, activityImage] = await Promise.all([
    embedImage(`https://cdn.discordapp.com/avatars/${id}/${avatar}.png?size=160`),
    activity === null || activity.imageUrl === null ? null : embedImage(activity.imageUrl),
  ]);
  return {
    username, displayName, status: data.discord_status, avatar: avatarImage,
    customStatus: custom?.state ?? null,
    activity: activity === null ? null : { ...activity, image: activityImage },
  };
}

function extract(page, pattern, label) {
  const match = page.match(pattern);
  if (match === null) {
    throw new Error(`YouTube page has no ${label}`);
  }
  return match.slice(1);
}

export async function readYoutube({ url, handle }) {
  const page = await (await request(url, {
    'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',
    'accept-language': 'en-GB', cookie: 'SOCS=CAI',
  })).text();
  const [subscribers] = extract(page, new RegExp(`"content":"${handle}".{0,1500}?"accessibilityLabel":"([\\d.,KM]+) subscribers?"`), 'subscriber count');
  const [views, age] = extract(page, /"accessibilityLabel":"([\d.,KM]+) views?".{0,400}?"accessibilityLabel":"([^"]+ ago)"/, 'video details');
  return { subscribers, views, age };
}
