import { Color, LocalStorage } from "@raycast/api";

export type PlayersResponse = { response: { player_count?: number } };

// Steam caches this answer for 15 minutes per address; `t` (the current minute) gets past it at most once a minute.
// A per-call timestamp would change useFetch's URL on every render and refetch forever.
export const playersUrl = (appid: number) =>
  `https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${appid}&t=${Math.floor(Date.now() / 60_000)}`;

export const steamDbUrl = (appid: number) => `https://steamdb.info/app/${appid}/charts/`;

// Steam's square community icon for a game, or undefined when Steam has none.
// Saved after the first lookup ("" for none), since a game's icon rarely changes.
export async function communityIconUrl(appid: number): Promise<string | undefined> {
  const saved = await LocalStorage.getItem<string>(`icon-${appid}`);
  if (saved !== undefined) return saved || undefined;
  const input = {
    ids: [{ appid }],
    context: { language: "english", country_code: "US" },
    data_request: { include_assets: true },
  };
  const res = await fetch(
    `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`,
  );
  if (!res.ok) return undefined; // not saved, so it's tried again next time
  const json = (await res.json()) as { response?: { store_items?: { assets?: { community_icon?: string } }[] } };
  const hash = json.response?.store_items?.[0]?.assets?.community_icon;
  const url = hash ? `https://cdn.akamai.steamstatic.com/steamcommunity/public/images/apps/${appid}/${hash}.jpg` : "";
  await LocalStorage.setItem(`icon-${appid}`, url);
  return url || undefined;
}

// Saved readings per game as [time, count] pairs, oldest first (see recordCount).
export type History = [number, number][];
export const historyKey = (appid: number) => `history-${appid}`;

// Green up / red down arrow for how `count` compares with the average of the readings saved in the
// last 24 hours, a grey dash when it is within 1% of it, nothing without a count.
// `color` matches the arrow, for colouring the count itself.
export function trendAccessory(count: number | undefined, history: History | undefined) {
  if (count === undefined) return undefined;
  const day = (history ?? []).filter(([time]) => time >= Date.now() - 24 * 3_600_000);
  if (day.length === 0)
    return { icon: "trend-same.svg", tooltip: "No readings from the last 24 hours yet", color: Color.SecondaryText };
  const avg = day.reduce((sum, [, c]) => sum + c, 0) / day.length;
  const hours = Math.max(1, Math.round((Date.now() - day[0][0]) / 3_600_000));
  const basis = `24h average of ${Math.round(avg).toLocaleString()} (${day.length} readings over ${hours}h)`;
  const diff = count - avg;
  if (Math.abs(diff) <= avg * 0.01)
    return { icon: "trend-same.svg", tooltip: `About the same as the ${basis}`, color: Color.SecondaryText };
  const up = diff > 0;
  const pct = avg > 0 ? ` (${Math.round((Math.abs(diff) / avg) * 100)}%)` : "";
  return {
    // Boxed icons from assets/: accessories can't have a background of their own.
    icon: up ? "trend-up.svg" : "trend-down.svg",
    tooltip: `${Math.round(Math.abs(diff)).toLocaleString()}${pct} ${up ? "above" : "below"} the ${basis}`,
    color: up ? Color.Green : Color.Red,
  };
}

// Count history per game as [time, count] pairs: the last 24 hours at one reading per 10 minutes.
export async function recordCount(appid: number, count: number) {
  const key = historyKey(appid);
  const history: History = JSON.parse((await LocalStorage.getItem<string>(key)) ?? "[]");
  history.push([Date.now(), count]);
  await LocalStorage.setItem(key, JSON.stringify(history.slice(-144)));
}
