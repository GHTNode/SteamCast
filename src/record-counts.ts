import { LocalStorage } from "@raycast/api";
import { playersUrl, PlayersResponse, recordCount } from "./steam";

// Runs in the background on the manifest interval: saves the current count of every pinned and recent game.
export default async function RecordCounts() {
  const lists = await Promise.all(
    ["pinned-games", "recent-games"].map(async (key) => JSON.parse((await LocalStorage.getItem<string>(key)) ?? "[]")),
  );
  const ids = new Set<number>(lists.flat().map((g: { id: number }) => g.id));
  // Drop saved readings of games that are no longer pinned or recent, so storage stays small.
  const stale = Object.keys(await LocalStorage.allItems()).filter(
    (key) => key.startsWith("history-") && !ids.has(Number(key.slice("history-".length))),
  );
  await Promise.all(stale.map((key) => LocalStorage.removeItem(key)));
  // allSettled: one game failing (offline, no stats) must not stop the others.
  await Promise.allSettled(
    [...ids].map(async (id) => {
      const res = await fetch(playersUrl(id));
      const count = res.ok ? ((await res.json()) as PlayersResponse).response.player_count : undefined;
      if (count !== undefined) await recordCount(id, count);
    }),
  );
}
