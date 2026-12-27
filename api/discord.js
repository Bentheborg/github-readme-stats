import { discordCard } from "../discord/src/components/social-card.mjs";
import { readDiscord } from "../discord/src/live-data.mjs";
import { themes } from "../discord/src/theme.mjs";

const DISCORD_ID = "422444198835257363";

export default async (req, res) => {
  const { theme = "dark" } = req.query;
  if (!Object.hasOwn(themes, theme)) {
    res.status(400).send("theme must be dark or light");
    return;
  }

  let card;
  try {
    card = discordCard(themes[theme], await readDiscord(DISCORD_ID));
  } catch (error) {
    console.error(error);
    res.setHeader("Cache-Control", "no-store");
    res.status(502).send("Discord status is unavailable");
    return;
  }

  res.setHeader("Content-Type", "image/svg+xml");
  res.setHeader(
    "Cache-Control",
    "max-age=0, no-cache, no-store, must-revalidate",
  );
  res.setHeader("Vercel-CDN-Cache-Control", "max-age=15");
  res.send(card);
};
