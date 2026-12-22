import { Action, ActionPanel, Icon, launchCommand, LaunchType, LocalStorage, Widget } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { useEffect } from "react";
import {
  communityIconUrl,
  historyKey,
  countTooltip,
  playersUrl,
  PlayersResponse,
  steamDbUrl,
  trendAccessory,
} from "../steam";

type RecentGame = { id: number; name: string; tiny_image: string };

async function loadGame(game: RecentGame) {
  // Any failure (offline, a non-JSON page from Steam, bad saved data) shows "n/a" instead of
  // failing the whole load, which would stop the widget from ever reloading.
  try {
    return await loadGameUnsafe(game);
  } catch {
    return { game, count: undefined, icon: undefined, trend: undefined, tooltip: undefined };
  }
}

async function loadGameUnsafe(game: RecentGame) {
  const [res, icon, saved] = await Promise.all([
    // Offline counts as "n/a"; the widget tries again on its one-minute reload.
    fetch(playersUrl(game.id)).catch(() => undefined),
    communityIconUrl(game.id).catch(() => undefined),
    LocalStorage.getItem<string>(historyKey(game.id)),
  ]);
  // Steam answers with an error for apps without player stats; show "n/a" for those.
  const count = res?.ok ? ((await res.json()) as PlayersResponse).response.player_count : undefined;
  const history = saved ? JSON.parse(saved) : undefined;
  return { game, count, icon, trend: trendAccessory(count, history), tooltip: countTooltip(history) };
}

const readPinned = async () => (await LocalStorage.getItem<string>("pinned-games")) ?? "[]";

// Up to 3 pinned games, with their counts loaded in the same step so the widget never reports
// "done loading" in between. Three rows fill one column of the card. `json` is what was read,
// so the widget can tell when the pins change.
async function loadPinnedGames() {
  const json = await readPinned();
  const games = await Promise.all((JSON.parse(json) as RecentGame[]).slice(0, 3).map(loadGame));
  return { json, games, loadedAt: Date.now() };
}

// Opens the search command, where pins can be added, removed and reordered with Ctrl+K.
const configureAction = (
  <Action
    title="Configure"
    icon={Icon.Gear}
    onAction={() => launchCommand({ name: "index", type: LaunchType.UserInitiated })}
  />
);

export default function PinnedGames() {
  const { data, isLoading, revalidate } = usePromise(loadPinnedGames);

  // Raycast keeps a visible widget running instead of reloading it, so check every second
  // whether the search command changed the pins, and reload when it did or the counts are a minute old.
  useEffect(() => {
    if (!data || isLoading) return;
    const timer = setInterval(async () => {
      if (Date.now() - data.loadedAt > 60_000 || (await readPinned()) !== data.json) revalidate();
    }, 1000);
    return () => clearInterval(timer);
  }, [data, isLoading]);

  return (
    <Widget.List
      layout="rows"
      isLoading={isLoading}
      actions={
        <ActionPanel>
          {data?.games[0] && <Action.OpenInBrowser title="Open in SteamDB" url={steamDbUrl(data.games[0].game.id)} />}
          {configureAction}
        </ActionPanel>
      }
    >
      {data?.games.map(({ game, count, icon, trend, tooltip }) => (
        <Widget.List.Item
          key={game.id}
          id={String(game.id)}
          icon={icon ? { source: icon, fallback: game.tiny_image } : game.tiny_image}
          title={game.name}
          accessories={[
            ...(trend ? [{ icon: trend.icon, tooltip: trend.tooltip }] : []),
            // Widget accessories have no tag background, so the count gets the arrow's colour as text colour.
            count === undefined
              ? { text: "n/a" }
              : {
                  text: { value: `${count.toLocaleString()} players`, color: trend?.color },
                  tooltip,
                },
          ]}
          actions={
            <ActionPanel>
              <Action.OpenInBrowser title="Open in SteamDB" url={steamDbUrl(game.id)} />
              {configureAction}
            </ActionPanel>
          }
        />
      ))}
      <Widget.EmptyState title="No pinned games" subtitle="Pin one with Ctrl+K in Steam Player Trends" />
    </Widget.List>
  );
}
