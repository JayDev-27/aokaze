# Aokaze · The Wind Isles

Open **Aokaze.html** directly in a browser with WebGL 2 and hardware acceleration. The standalone game includes Three.js, the models, the sky, the portrait, and synthesized audio. It makes no network requests.

Explore the lake and shrine town as Yuna or Ren. The east road goes up through Cedar Pass. Turn around at the start and follow the trail south for Lotus Vale and its pond. Press M or tap the minimap to travel to the surrounding mountains. Enter the buildings through the open south-facing doors between the lanterns. A shrine is just east of the starting trail. Collect the five gold wind sigils in any order, then go through the north gate. After the flight to the Sky Palace, explore the six smaller islands and collect their sky sigils. Quest progress saves in browser storage when available. The starting position resets on reload.

| Action | Desktop | Touch |
| --- | --- | --- |
| Dive while swimming | Q to descend, Space to surface | Dive to descend, jump to surface |
| Climb a waterfall | Hold Space beside the falling water | Hold the jump arrow |
| Open a chest | E when close | Tap Open chest |
| Visit the guardians, land early or return | G | Tap the quest button, then Land at palace or Return from palace |
| Switch between Yuna and Ren | C | Tap the portrait |
| Move | WASD | Left stick |
| Sprint | Hold Shift | Hold wind button |
| Look around | Hold right or left mouse and drag, or use the arrow keys | Drag |
| Fullscreen | V or the fullscreen icon | Fullscreen icon where supported |
| Free look | Pause → Camera, then click the scene. Hold Alt or Option to show the cursor | Drag |
| Zoom | Scroll | Pinch |
| Jump | Space | Up arrow button |
| Glide | Jump again in midair | Jump again in midair |
| Ascend after unlocking free flight | Hold Space while flying | Hold jump |
| Descend after unlocking free flight | Hold Shift while flying | Hold wind button |
| Talk to a nearby guide | E | Tap the talk prompt |
| Map | M | Tap the minimap or choose World map from Pause |
| Emotes | H for the menu or 1–6 | Tap the smile button |
| Walk upstairs or downstairs | R or F from a landing | Tap Upstairs or Downstairs |
| Inspect a hidden object | E | Tap the prompt |
| Music and sound | B | Speaker |
| Photo mode | P | Camera |
| Pause and settings | Escape | Pause |

Click the clock or press Escape to choose the time and weather independently. Time advances through a full day in eleven minutes on Auto. Between 07:00 and 17:00, each in-game hour lasts 45 seconds. The other hours last 15 seconds. One short rain shower occurs in each cycle of twelve weather changes. Manual options hold the selected conditions until you change them. Footprints fade in snow, flowers respond to the weather and lanterns light up at night.

The pause menu lets you switch characters. It also offers graphics presets and a way back to the trail without losing progress. Restart adventure asks once more before erasing progress. Audio starts muted. Photo mode hides the interface and exports the scene as a PNG. Choose Portrait in photo mode for a close look at the active character.

## Cherry Grove

Open **M → Cherry Grove** or choose the pink flower on the western island. Follow the lanterns to the fountain beneath the old cherry tree. Three chests are hidden around the tree. Opening all three awakens the floating lanterns. Charms save locally when browser storage is available.

## Waterfall climbing

Choose **Pause → Visit Sky Palace Falls** or approach any of the nine waterfalls. Surface first if you are diving. When the climb prompt appears, hold Space or the jump arrow until you reach the spring above. Releasing drops you back down. Hold again while beside the water to catch it. The upper pools are shallow enough to wade through. This route works before free flight unlocks.

## Temples and exploration

Open the map and select **Temples** to zoom into town. Pan by dragging and zoom with the wheel, two fingers or the plus and minus controls. Select a red floor marker, then **Travel** to arrive at the south entrance. The tallest tower is the five-storey Sky Palace in the north. Tap an empty place on the map to pin a waypoint and see its distance. The line to the pin also appears on the minimap. Open the map and tap × beside the pin name to remove it.

The 44 residences share structural layouts and have individual names, facades, tile finishes and screen paintings. Zoom in further to see single-storey markers. The 25 multi-storey buildings have 36 upper floors between them. The first flight is on the right as you enter. Walk up to the rear landing, cross to the other flight and turn back toward the windows. Use the reverse route to descend. The optional Upstairs and Downstairs buttons walk the same route. Moving manually takes control back. The camera changes to first person in tight spaces. Jump and glide are disabled inside towers.

There are five folded gold cranes hidden around the world. Approach one and press E. Check the emote menu for your collection count. Finding them all unlocks Sky dance. Crane discoveries save in browser storage when available. Restart adventure clears the cranes, blossom charms and main quest. Talk to Mio near the bridge for a hint.

On land, use 1 for Wave, 2 for Bow, 3 for Cheer, 4 for Salute and 5 for Dance. A gesture turns the active character toward the camera. Movement cancels the gesture. Number keys work in photo mode too.

Use Adaptive graphics for automatic resolution changes. **Ultra** raises the pixel budget and doubles the reflection texture width and height compared with Adaptive. The extra detail requires more GPU time. Battery saver lowers the resolution and updates reflections less often.

## Mountain ring

Open the map with **M** or tap the minimap. Select a fast travel destination by name. Travel works before unlocking flight. Choose **Return to shrine trail** to go back. The mountain belt is continuous, so you can also swim out from the coast, walk between habitats or fly over the ridges.

| Direction | Biome | Wildlife and vegetation |
| --- | --- | --- |
| North | Snow | Arctic foxes among snow-covered conifers |
| Northeast | Alpine tundra | Mountain hares, low herbs and purple flowers |
| East | Subalpine | Stags, evergreens and lupines |
| Southeast | Forest | Spotted fawns, butterflies and woodland flowers |
| South | Grassland | Rabbits, butterflies and wildflower meadows |
| Southwest | Foothills | Red foxes, autumn groves and red flowers |
| West | Desert | Fennecs, flowering cacti and succulents |
| Northwest | Volcano | Fire salamanders and rust-colored rosettes |

The animals are non-hostile scenery. Lava flows are visual and safe to cross. Weather controls still affect the whole world. Look below the Sky Palace for the twin falls. Seven more falls descend from the smaller islands.

## The Sunken Garden

Open the pause menu and choose **Visit the Sunken Garden**. You can also enter the lake west of the bridge on foot, then press Q or tap Dive. Tap again for a deeper dive or hold to descend continuously. Swim with the usual movement controls. Press Space or tap jump once to return to the surface. You can swim under the bridge or cross on foot using the arched deck. The wreck hull and stone arch are solid, with an open passage under the arch. The kelp, coral and rigging are decorative.

Two sea turtles circle the wreck. Look for translucent jellyfish near the kelp and the violet sponge garden. For the violet sponge garden, swim past the wreck toward the left side of the stone arch. Swim toward the kelp and tilt the camera up for a view through the leaves. The outer sea has a shallower seabed with colonies of coral, fish and kelp.

Snow freezes the lake, channel and pond. If snow begins underwater, the current brings you to the surface. Choose clear weather to melt the ice. The outer sea remains open.

The underwater renderer in [src/abyss.js](src/abyss.js) adapts the caustic lighting, kelp motion, coral growth and manta animation from [Abyssal Garden](https://github.com/Noniv/abyssal-garden/tree/a596354) to Three.js and WebGL 2. Copyright © 2026 Maksymilian Dendura. The [MIT license](public/abyssal-garden-LICENSE.txt) is included in the standalone build.

## Sky Palace guardians

Choose **Visit the dragons** under the quest tracker at any point during exploration. The camera follows Vermilion and Azure, then you land in front of the palace. Vermilion trails sparks and fire, and Azure leaves a trail of ice crystals. Both dragons keep patrolling without attacking. Select **Return from palace** to travel back to your starting point. This excursion leaves the main quest and free flight unlock intact. The guardian tour resets between sessions.

Yuna has rose-tipped ivory wings and Ren has blue flight feathers. Fly or glide onto a tiled roof to land on its slope. You can walk up to the next storey or jump off. On a phone the game stays in landscape layout even when orientation lock keeps the browser in portrait. Turn the device until the controls are upright.

## Development

Use Node.js 22.12 or later. Run `npm ci` followed by `npm run dev` for the Vite server. Run `npm test` to check terrain, objectives, island reachability, stair traversal, emote joints, roof collision, bridge clearance, ice, lake depth and dragon patrols. Run `npm run build` to regenerate the site in `dist/` and the portable `Aokaze.html` file.

The world uses seeded geometry and wind shaders, a lower-resolution planar reflection, a baked directional shadow map and an adaptive pixel budget. All 44 buildings have walkable interiors. Treads, floor slabs, railings and landings share their dimensions with the collision system. The inner mountain belt is playable up to a radius of 272 world units. The distant peaks beyond it are scenery. The renderer reuses nearby grass tiles, batches vegetation by region and generates a local seabed around the swimmer.

The original illustration prompts and runtime image paths are in [art.md](art.md). Three.js is redistributed under the MIT license, included in the offline file.
