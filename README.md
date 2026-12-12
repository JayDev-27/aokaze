<div align="center">
  <a href="https://aokaze.brawlverse-rooms.workers.dev/"><img src="assets/logo.svg" width="92" alt="Aokaze winged star"></a>
  <h1>Aokaze · The Wind Isles</h1>
  <p><strong>Climb a waterfall, dive beneath a shrine bridge and fly alongside two dragons.</strong></p>
  <p>
    <a href="https://aokaze.brawlverse-rooms.workers.dev/"><img src="https://img.shields.io/badge/PLAY%20NOW-Cloudflare-147d83?style=flat-square" alt="Play now on Cloudflare"></a>
    <img src="https://img.shields.io/badge/Three.js-WebGL%202-147d83?style=flat-square" alt="Three.js and WebGL 2">
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-147d83?style=flat-square" alt="MIT License"></a>
    <img src="https://img.shields.io/badge/Desktop-Touch-147d83?style=flat-square" alt="Desktop and touch controls">
  </p>
  <p>
    <a href="https://aokaze.brawlverse-rooms.workers.dev/"><strong>Play in your browser ↗</strong></a> ·
    <a href="#on-mobile">Mobile views</a> ·
    <a href="GUIDE.md">Player guide</a> ·
    <a href="#run-locally">Run locally</a> ·
    <a href="trailer/README.md">Making the trailer</a>
  </p>
  <a href="https://aokaze.brawlverse-rooms.workers.dev/"><img src="assets/flight.gif" width="690" alt="Ren glides toward Sky Palace at dusk as Vermilion circles the pagoda"></a>
</div>

## Your first flight

Start on the shrine trail as **Yuna** or **Ren**. Collect five gold wind sigils in any order, then pass through the north gate. Your first flight takes you to the Sky Palace. From there, six more sigils are scattered across the floating islands.

- **Follow the dragons.** Press **G** to visit Vermilion and Azure at any point. Both guardians are friendly.
- **Look upstairs.** Search 44 residences for five folded cranes to unlock a secret dance.
- **Earn eight seals.** Read the ledger in each mountain lodge. Ring the bells at Star Observatory, race through the rings at Amber Mill and light the Frost Lodge beacons.
- **Make a friend.** Pet the rabbit downhill from the starting trail and ask it to follow you.
- **Chase the seasons.** Cross the lake on foot when it freezes, then return on a clear day to swim through the reef.
- **Take the long way up.** Hold **Space** beside any of the nine waterfalls to climb to its source before you unlock flight.

## A travel album

<table>
  <tr>
    <td width="50%"><img src="assets/shrine-trail.jpg" width="100%" alt="Yuna on the sunflower-lined path to the red shrine gate"><br><strong>Shrine Trail</strong> · Follow the gold sigils to the bridge.</td>
    <td width="50%"><img src="assets/vermilion.jpg" width="100%" alt="The red dragon Vermilion flies past the palace roof"><br><strong>Dragon Court</strong> · Watch the guardians circle the tower.</td>
  </tr>
  <tr>
    <td><img src="assets/cherry-grove.jpg" width="100%" alt="The fountain under the old cherry tree beside a red chest"><br><strong>Cherry Grove</strong> · Find three charms to wake the lanterns.</td>
    <td><img src="assets/sunken-garden.jpg" width="100%" alt="Yuna swims through coral, kelp and a school of reef fish"><br><strong>Sunken Garden</strong> · Look for turtles near the wreck.</td>
  </tr>
</table>

## On mobile

Play in landscape. Move with your left thumb and swipe with your right to look around. Release the stick and pinch on the right to zoom. Tap **Pause → Controls → Reset camera** to return to the usual view.

<table>
  <tr>
    <td width="50%"><a href="assets/mobile-trail.jpg"><img src="assets/mobile-trail.jpg" width="100%" alt="Yuna on the shrine trail with a joystick on the left and sprint and jump buttons on the right"></a><br><strong>Shrine Trail</strong> · Tap the portrait to switch characters.</td>
    <td width="50%"><a href="assets/mobile-grove.jpg"><img src="assets/mobile-grove.jpg" width="100%" alt="Landscape phone view of Yuna under the giant cherry tree with a chest beside the lanterns"></a><br><strong>Cherry Grove</strong> · Look for treasure beneath the blossoms.</td>
  </tr>
  <tr>
    <td><a href="assets/mobile-map.jpg"><img src="assets/mobile-map.jpg" width="100%" alt="Island map with numbered regions and touch-friendly fast travel destinations"></a><br><strong>World map</strong> · Tap the minimap to choose a destination.</td>
    <td><a href="assets/mobile-settings.jpg"><img src="assets/mobile-settings.jpg" width="100%" alt="Mobile pause menu with graphics, time, weather, sound and fullscreen settings"></a><br><strong>Settings</strong> · Try switching the weather to snow at the lake.</td>
  </tr>
</table>

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk | Hold **Z** with **WASD** | Tilt the stick slightly |
| Move and sprint | **WASD** and **Shift** | Stick and wind button |
| Look around | Right-drag or use the arrow keys | Drag |
| Jump, glide or climb | **Space** | Jump arrow |
| Dive and surface | **Q** and **Space** | Dive and jump |
| Interact or pet | **E** | Tap the prompt |
| Follow or release | **F** nearby or **X** to release | Follow me or Release |
| Wave or bow to wildlife | **R** | Wave or Bow |
| Map and fast travel | **M** | Minimap |
| Change character | **C** | Portrait |
| Fullscreen | **V** | Fullscreen icon where supported |

Choose **Pause → Controls → Camera** for free look, then click the scene. Hold **Alt** or **Option** to use the cursor. Progress saves in the current browser when storage is available.

See the [player guide](GUIDE.md) for the [eight mountain biomes](GUIDE.md#mountain-ring), photo mode, emotes and hidden treasures.

## Run locally

Use Node.js 22.12 or later and a browser with WebGL 2 and hardware acceleration.

```sh
git clone https://github.com/JayDev-27/aokaze.git
cd aokaze
npm ci
npm run dev
```

| Command | Result |
| --- | --- |
| `npm test` | Checks traversal, terrain, weather, water, rooftops and dragon paths. |
| `npm run build` | Creates the site in `dist/` and a self-contained `Aokaze.html` you can open offline. |
| `npm run deploy` | Builds and publishes `dist/` to the **aokaze** Worker in the authenticated Cloudflare account. Sign in first with `npx cf auth login`. |

## Behind the scenery

Three.js builds the terrain from a seed. Grass tiles follow the player, vegetation is batched by region and the seabed forms around the swimmer. **Ultra** is the default. Choose **Adaptive** to balance sharpness with frame rate or **Battery saver** for lighter rendering. The game remembers your choice in this browser.

The [art notes](art.md) describe the character textures and sky. The [trailer project](trailer/) includes the camera paths, title sequences and original instrumental score.

## License

Aokaze is available under the [MIT License](LICENSE). Copyright © 2026 Jatin Pandey.

## Credits

Created by [Jatin Pandey](https://github.com/JayDev-27) with Codex. The game uses [Three.js](public/three-LICENSE.txt). The underwater renderer adapts work from [Abyssal Garden](https://github.com/Noniv/abyssal-garden/tree/a596354) by Maksymilian Dendura, used under the [MIT license](public/abyssal-garden-LICENSE.txt).

<div align="center">
  <a href="https://aokaze.brawlverse-rooms.workers.dev/"><strong>Return to the Wind Isles ↗</strong></a>
</div>
