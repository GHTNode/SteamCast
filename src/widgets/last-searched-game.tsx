import { Action, ActionPanel, Icon, launchCommand, LaunchType, LocalStorage, Widget } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { useEffect } from "react";
import { communityIconUrl, playersUrl, PlayersResponse, steamDbUrl } from "../steam";

type RecentGame = { id: number; name: string; tiny_image: string };

async function loadGame(game: RecentGame) {
  const [res, icon] = await Promise.all([fetch(playersUrl(game.id)), communityIconUrl(game.id).catch(() => undefined)]);
  // Steam answers with an error for apps without player stats; show "n/a" for those.
  const count = res.ok ? ((await res.json()) as PlayersResponse).response.player_count : undefined;
  return { game, count, icon };
}

const readPinned = async () => (await LocalStorage.getItem<string>("pinned-games")) ?? "[]";

// Up to 3 pinned games, with their counts loaded in the same step so the widget never reports
// "done loading" in between. Three rows fill one column of the card. `json` is what was read,
// so the widget can tell when the pins change.
async function loadPinnedGames() {
  const json = await readPinned();
  const games = await Promise.all((JSON.parse(json) as RecentGame[]).slice(0, 3).map(loadGame));
  return { json, games };
}

// Opens the search command, where pins can be added, removed and reordered with Ctrl+K.
const configureAction = (
  <Action
    title="Configure"
    icon={Icon.Gear}
    onAction={() => launchCommand({ name: "index", type: LaunchType.UserInitiated })}
  />
);

export default function LastSearchedGame() {
  const { data, isLoading, revalidate } = usePromise(loadPinnedGames);

  // Raycast keeps a visible widget running instead of reloading it, so check every second
  // whether the search command changed the pins, and reload only when it did.
  useEffect(() => {
    if (!data || isLoading) return;
    const timer = setInterval(async () => {
      if ((await readPinned()) !== data.json) revalidate();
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
      {data?.games.map(({ game, count, icon }) => (
        <Widget.List.Item
          key={game.id}
          id={String(game.id)}
          icon={icon ? { source: icon, fallback: game.tiny_image } : game.tiny_image}
          title={game.name}
          accessories={[{ text: count === undefined ? "n/a" : `${count.toLocaleString()} players` }]}
          actions={
            <ActionPanel>
              <Action.OpenInBrowser title="Open in SteamDB" url={steamDbUrl(game.id)} />
              {configureAction}
            </ActionPanel>
          }
        />
      ))}
      <Widget.EmptyState title="No pinned games" subtitle="Pin one with Ctrl+K in Steam Player Count" />
    </Widget.List>
  );
}
