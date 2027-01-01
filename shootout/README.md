# Shootout

Open `index.html` on the website to play. There are three ways to play:

- **Bots or target range**: runs in your browser, nothing to set up.
- **Friends with a code**: the host's browser runs the match. It uses the free public PeerJS service to introduce players, and then they connect directly. The host's browser decides every hit, so the host could cheat.
- **Game server**: the server decides everything, so no player is in charge.

## Setting up a game server

GitHub Pages can't run a server, so this needs a host that runs Node.js 20 or newer and allows WebSockets. Use the whole repository, with these commands:

- Build: `npm install --prefix shootout/server`
- Start: `node shootout/server/server.mjs`

The server reads its port from `PORT` (8080 if unset). Opening its address in a browser plays the game straight away. To use it from the website instead, put its address, starting with `wss://`, in `data/server.js`.

To try it on your own computer, run both commands and open http://localhost:8080.

## Files to edit

- `data/weapons.js`: weapon and attachment stats
- `data/gore.js`: body zones, what tears or bursts, limits and colours
- `data/modes.js`: match rules and bot skill
- `shared/map.js`: the map, as boxes

Every model and sound is made in code. `lib/peerjs.min.js` is PeerJS 1.5, used under the MIT licence in `lib/peerjs-LICENSE.txt`.
