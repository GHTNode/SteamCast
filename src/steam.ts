import { LocalStorage } from "@raycast/api";

export type PlayersResponse = { response: { player_count?: number } };

export const playersUrl = (appid: number) =>
  `https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${appid}`;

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
