# Steam Players

A [Raycast](https://raycast.com) extension: search a Steam game and see how many people are playing it right now.

## Install

Have [Raycast](https://raycast.com) running, then run one command.

**Windows** (PowerShell):

```powershell
irm https://raw.githubusercontent.com/GHTNode/SteamCast/main/install.ps1 | iex
```

**macOS** (Terminal):

```sh
curl -fsSL https://raw.githubusercontent.com/GHTNode/SteamCast/main/install.sh | bash
```

The installer gets Node.js if needed, downloads SteamCast to `~/SteamCast` and loads it into Raycast. When **Steam Player Count** shows up in Raycast, press Ctrl+C in the terminal; the extension stays installed. Run the same command again to update.

- Search the Steam store and see live player counts
- Pin games and reorder them; recent searches are remembered
- **Pinned Games** widget shows live counts for your pinned games (refreshes every 10 minutes)
- Open any game on SteamDB

## Development

```sh
npm install
npm run dev
```

Requires Raycast on macOS or Windows.

## License

MIT
