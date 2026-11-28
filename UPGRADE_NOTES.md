# Upgrade notes

## Konnichian-inspired pond walk

- Replace the pale slabs on the pond-side route with 16 irregular instanced slate steps. Step centers, bridge clearance, and navigation remain unchanged. The 528-triangle step uses a tangent-space normal bake from a 35,328-triangle Blender source; rebuild it with `blender -b -t 4 -P assets/roji/build-stepping-stone.py`.
- Recess the meadow around the pond into local procedural moss and leaf-litter patches. Layer faceted broadleaf shrubs and fern leaflets along the outside bank; balanced quality uses fewer instances and a simpler leaf mesh. Daylight adds a subtle fixed dapple to pond-facing shoji; nighttime does not use that material treatment.
- Preserve the koi motion and water, the tea service and camera, and the path through the grove. No new npm dependencies or remote textures.

## Koi pond day/night surface pass

- Replace center rings with small, shore-faded wakes anchored to each fish's rendered position and heading. Wakes grow with movement and turn speed, and are suppressed in reduced motion.
- Preserve the pond footprint, water level, basin, swim paths, feeding, and player collision. Add a cool daylight sheen and a faint amber nighttime sheen on the shoji side; these are surface shading, not a full fluid or reflection simulation.

## Ember & Slip: four-leg night reference

- Rebuild the tea table on four splayed cedar legs, with the tabletop and teaware kept on the same local plane. The seated camera frames the feet on both landscape and portrait viewports; it widens smoothly during the lift to keep the handle in frame and does not change the standing camera settings.
- Restore the dark navy night beyond the horizon, keep warmth local to lanterns, restore the roof shadow contribution, and add soft contact under the feet, bench, and teaware. The teapot's contact lightens and spreads as it lifts.
- The terrace uses one feathered boundary over irregular gravel, combining offset grain and instanced small stones without an extra texture download. Its navigation and the pour timing, controls, and sound are unchanged.

## Ember & Slip: environment review checkpoint

- Visual direction: a matte cedar-and-stone palette in daylight, cooler layered mountains after sunset, and warm pockets around the paper lanterns. The sky, terrain, gravel, stone, and timber finishes are generated in the app; no external texture fetches or new dependencies.
- The arrival path and shoji have softer shadows and textured finishes. The hall adds shallow framing and rafters, the koi pond gets a view-dependent sky tint (not a reflection pass), the bamboo route has quieter ground color, and the Tea Terrace adds a rounded cedar tabletop.
- Preserves the existing walkable layout, day/night control, doors, koi feeding, and the Ember & Slip pour sequence. Existing grass, star, and water reduced-motion settings still apply.
- Build, lint, and all 35 existing checks passed. Visual review captured the same cameras across six desktop views and two mobile-sized views in cloud Chromium. Those captures do not establish performance or touch feel on a physical phone. High quality, device frame rate, and speaker playback still need hardware testing.

## Follow-up: living garden and interactions

`dojo-living-garden-interactions.patch` applies **after** `dojo-pond-grass-expanded-garden.patch`. It contains code and documentation only, with no new packages, lockfile changes, GLBs, images, or audio downloads.

- Koi feeding uses a new event and visible food for every drop. Clicked positions are clamped to the deep region. Each fish has a separate target; another feed is accepted immediately. Status messages now expire, removing the stale bell/feeding text.
- Teapot/table and bench interactions are separate. Pouring animates the pot, a liquid stream, cup fill, and steam. A 4.8-second busy state explains an unfinished pour. Benches/cushions show a seated visitor with a side panel instead of obscuring the garden with the old modal.
- Opening/closing doors plays a short synthesized scrape and wooden stop. Reversing the door replaces its previous scrape. Muting cancels pending effects, including delayed pouring sounds.
- A 48-second quiet theme and sparse breathy flute phrases use local Web Audio buffers. The theme is global; flute uses tea-garden proximity. Each has a volume slider. All sound remains opt-in. These are synthesized approximations, not sampled Japanese instruments or a licensed music track.
- Tree crowns use smaller irregular clusters with smooth normals and bent trunks. A stream cutout has separate bed/bank/water heights. The arched bridge shares its height profile with walking collision; the trail and grass masks are updated together.
- An optional guided walk visits five stops and waits for Continue at each. Pause/Resume and Leave guide are available; manual movement cancels guidance. Arrival releases the pointer so the controls are visible.
- First/third person share one visitor position, so V changes the camera without teleporting. The lightweight code-built character has articulated walking/sitting poses. The follow camera checks dojo/bridge geometry; decorations still do not all have camera or player collision. A future rigged GLB can replace `VisitorAvatar.tsx`.

Validation: TypeScript and Vite production build; full ESLint with zero warnings; 12 navigation, 6 landscape, 10 ambience, and 7 living-garden checks (35 total). New checks cover consecutive feeding, fish spacing and pond bounds, the tea timeline, every guided route segment, bridge floor/rail behavior, real stream terrain clearance, musical volume/proximity, door reversal, mute, and audio cleanup. Patch application is checked against the exact previous delivery.

Browser visuals, camera feel, perceived audio quality, touch behavior, and device frame rate have not been exercised here. The build retains Vite's existing large-chunk warning. Try V while standing and moving, repeated feed clicks, teapot versus bench clicks, both doors with sound enabled, and the guided route. The music and character can be refined after seeing/hearing them on your device.

Commands: `npm run lint`, `npm run build`, `npm run check:navigation`, `npm run check:landscape`, `npm run check:ambience`, `npm run check:living-garden`.

Suggested commit: `feat: add garden rituals, guided walk, and third-person visitor`

Based on the supplied ZIP and GitHub main commit `0e0b4333ac53891280639b347afd49d646a6ffd9`. The repository main commit matched the uploaded archive at inspection time.

## Scope

This is a substantial visual and interaction pass. Dependencies and package-lock.json are preserved. Build now runs TypeScript first, and a small navigation regression script is included.

No GitHub commits, pushes, or live deployments were made. The archive contains the updated source and a separate patch under `upgrade/`.

## Landscape patch: deeper pond, blade grass, and expanded grounds

`dojo-pond-grass-expanded-garden.patch` applies after `dojo-lint-ambience-night-sky.patch`. It contains only source, documentation, and test changes. Existing models and package-lock.json are unchanged.

The dark streaks were caused by coplanar geometry: the old pond cylinder's top was `-0.07 + 0.2 / 2 = 0.03`, exactly the height of the opaque water circle. Both surfaces are replaced. The terrain now has an elliptical opening; the island sidewall has no top cap; the basin slopes down to -1.25; fish swim around -0.52; and the single transparent surface is at -0.14. Pebbles and lily pads provide visible depth cues. Water normals and separate ripple rings animate gently. This is stylized transparent water, without scene refraction or a reflection render pass.

The walkable radius increases from 23 to 36, approximately 2.45 times the area. The ground radius, camera framing, zoom limit, fog distance, and shadow coverage expand with it. A lantern trail leads to an interactive Tea garden with benches, a table, teapot, cups, and a breathing session. Furniture collision and clear trail routes are included. Original decorative objects still do not all have physics colliders.

The old octahedral grass instances are replaced by 2,400/4,600 instanced tufts in Balanced/High quality. Each tuft has five thin curved blades, totaling 48,000/92,000 grass triangles in one instanced mesh. Root-to-tip color, patchy placement, and wind add variation. Grass does not cast individual shadows, which limits cost and avoids the previous large triangular grass shadows. Reduced motion freezes grass and water animation.

Validation: full ESLint with zero warnings; TypeScript and production build; 12 navigation checks; seven existing audio checks; six new geometry checks. The geometry checks raycast the pond opening and basin to confirm no ground spans the water and the bed has upward-facing triangles. They also check submerged fish clearance, distinct height layers, finite geometry, and grass ribbon dimensions. The patch is checked against the exact previous patch result. Browser rendering, shader appearance, audio, and device frame rate have not been tested here.

Try the pond close up and from above; feed the koi; walk the trail into Tea garden; use Sit and breathe; toggle Night, High/Balanced quality, and reduced motion. On a phone, scroll the destination row to reach Tea garden.

## Follow-up: lint fixes, nearby ambience, and night sky

`dojo-lint-ambience-night-sky.patch` applies to the last delivered ZIP that includes the bonsai. It contains code and documentation changes only. No GLB, image, audio file, dependency, or lockfile update is required.

- The bonsai animation now updates an object obtained through a Three.js ref, avoiding mutation of a hook result.
- The shared experience hook and surface utilities live outside component-only modules, so Fast Refresh no longer reports mixed exports. Component imports are updated together.
- Camera movement uses the mutable frame callback camera. The breathing timer starts at zero when its component mounts, without a synchronous state update inside an effect.
- A shared repeated-texture hook clones cached textures before setting wrap/repeat values in the original unused components. It disposes only the owned clone. This resolves the remaining original lint failures without disabling rules.
- Wind/rustling leaves are strongest near the sakura tree; water/droplets are strongest near the pond. Both use smooth distance fades. Walking listens at the visitor position; overview listens at the camera's target. Sound remains opt-in through the existing sound button.
- Night adds a blue sky gradient, a cratered moon and halo, twinkling stars, and cool directional light. The Garden night viewpoint includes the sky. Balanced/High use 1,300/2,600 stars; reduced motion freezes twinkling. The sky remains mounted but hidden during daytime, retaining the same star positions.

Validation for this patch: full ESLint with zero warnings, TypeScript checking, production build, seven audio graph/proximity checks, nine navigation checks, and patch application against the last delivered ZIP. The moon's projection was checked mathematically in the Garden night camera at desktop and portrait viewport sizes. Browser rendering, shader appearance, and listening tests have not been performed.

After applying, run `npm run lint`, `npm run build`, `npm run check:ambience`, and `npm run check:navigation`. To try the features, enable sound, walk toward the pink tree and then the pond, move away, and test mute/unmute. Switch to Night and test both graphics-quality settings and reduced motion.

## Verified in this environment

- TypeScript project checking.
- Production Vite build.
- Navigation regression checks for every destination spawn, the open entrance route, closed doors, side/back walls, the pond, the walking boundary, and entrance floor height.
- Changed-file diff and production asset references.
- Bonsai GLB header and embedded buffers; parsed with the installed Three.js GLTFLoader. Geometry attributes are finite, the base meets ground level, and the plant can turn independently of its stand.
- Nine navigation checks now include the bonsai stand and the adjacent garden path.

## Not yet verified in a browser

Visual appearance, mouse capture, audio playback, touch gestures, GPU performance, WebGL recovery, and screen-reader interaction were not exercised in a browser during this pass. A successful build is not a substitute for those checks.

Please try the following on desktop and an actual phone:

1. Rotate/zoom the overview and visit all five destinations.
2. Walk from the gate into the hall. Close/open the doors, then try passing through a wall or into the pond.
3. Ring the bell with sound off and on. Mute again.
4. Feed the koi and watch them gather, then return to their paths.
5. Read the scroll and start/end a breathing session. Confirm Escape and focus return.
6. Change quality and reduced motion. In walking mode, switch tabs and verify movement stops.
7. Select Garden → Inspect the bonsai. Drag its preview, turn the pot, close the panel, and check the same pot orientation in the garden. Repeat with reduced motion enabled.

## Practical limitations

- The default camera is an orbit overview. It may pass through architecture when manually orbiting very close; first-person movement has wall and pond collision.
- Collision covers the building walls, doors, pond, bell stand, bonsai stand, and world edge. Trees, cushions, the gate, and other small decorations do not have full physics colliders.
- Balanced quality limits resolution and shadow size; frame rate still depends on device/GPU.
- Most new assets are editable React/Three.js geometry. The bonsai also has a self-contained exported GLB, with its editable generator included in `scripts/build-bonsai.mjs`.
- The scroll contains starter text to customize. No invented personal portfolio claims were added.
- The old unused component files still contain their original texture URLs and sample code. They are not imported by the new active scene.
- The original bamboo GLB is retained, but is not loaded by the new scene.

## Optional tooling

The project already includes Three.js, React Three Fiber, Drei, GSAP, and Lucide. No additional package was needed for the new scene.

The to3D integration was connected and its upload panel opened, but the image upload did not return a confirmed conversion. The upload issue remains undiagnosed. The bonsai was therefore built directly with Three.js geometry and exported to GLB; no to3D-generated model is included. Its 403 KiB asset uses 9 meshes and 20,948 triangles, with no external textures or additional dependencies. The production build includes the model.

For richer models, a future asset pass can import licensed GLBs and optimize them with gltfjsx/glTF Transform. Asset scale, material consistency, and mobile performance should be checked after each import.
