# NEON REQUIEM // 2099 — Online 1v1

This package adds a small Socket.IO server so two different computers can join the same duel room. It is designed to be deployed as one Node web service.

## Deploy it (Render)

1. Create a GitHub account if you do not already have one.
2. On GitHub, create a **new private repository** named `neon-requiem-multiplayer`.
3. Upload the **contents** of this folder to the repository. The `package.json` and `server.js` must be in the repository's top/root level, and `index.html` must be inside `public/`.
4. Go to https://render.com/ and sign in with GitHub.
5. Choose **New + → Web Service**, then connect your `neon-requiem-multiplayer` repository.
6. Set:
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance type:** choose an available plan
7. Click **Deploy** and wait for Render to finish. Render will show a public URL ending in `onrender.com`.
8. Open that URL. The game will create a room code and show an invite link in the game. Copy it and send it to one friend.
9. Your friend opens the exact invite link. Both of you press Start. Do not remove the `?duel=...` part of the link.

## How rooms work

- First person to open a room link is player 1.
- Second person using that exact link is player 2.
- A third player is rejected because rooms are 1v1.
- If the host disconnects, the friend can refresh the same link to reconnect.
- To create a different duel, open the main site without a `?duel=` query; it generates a new room.

## Important notes

- The game needs to stay hosted; a local `file://` link or the old `neon-requiem-2099.local` address will not work for friends.
- The server relays player movement, visual shots, and hit/round events. This is a lightweight casual multiplayer implementation, not a competitive anti-cheat server.
- If Render's free plan is unavailable or sleeps, use an always-on plan or another Node host that supports WebSockets.
- Do not put secrets or passwords in the game files.

## Run on your own computer first (optional)

Install Node.js 18 or newer, open a terminal in this folder, then run:

```bash
npm install
npm start
```

Open `http://localhost:3000`. This local address is only for your computer; friends cannot join it unless you deploy it publicly.
