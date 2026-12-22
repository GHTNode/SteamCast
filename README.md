# Steam Player Trends

A [Raycast](https://raycast.com) extension: search a Steam game and see how many people are playing it right now and how that compares with the last 48 hours.

## Install

Have [Raycast](https://raycast.com) running, then run one command.

**Windows** (PowerShell):

```powershell
irm https://raw.githubusercontent.com/GHTNode/SteamPlayerTrends/main/install.ps1 | iex
```

**macOS** (Terminal):

```sh
curl -fsSL https://raw.githubusercontent.com/GHTNode/SteamPlayerTrends/main/install.sh | bash
```

The installer gets Node.js if needed, downloads Steam Player Trends to `~/SteamPlayerTrends` and loads it into Raycast. When **Steam Player Trends** shows up in Raycast, press Ctrl+C in the terminal; the extension stays installed. Run the same command again to update.

Run the **Record Player Counts** command once to turn on the background readings the trend arrows need.

Coming from SteamCast? Raycast treats this as a new extension, so pin your games again, then remove the old **Steam Players** extension and the `~/SteamCast` folder.

- Search the Steam store and see live player counts
- Pin games and reorder them; recent searches are remembered
- **Pinned Games** widget shows live counts for your pinned games (refreshes every minute)
- Arrows show whether a count is above or below its 48-hour average, or near its 48-hour peak or low; hover over them or the count for details
- Open any game on SteamDB

## Development

```sh
npm install
npm run dev
```

Requires Raycast on macOS or Windows.

## License

MIT
