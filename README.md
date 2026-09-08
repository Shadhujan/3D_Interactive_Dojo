# Dojo — An Interactive Garden

An explorable, stylized Japanese garden and dojo, built with React, TypeScript, Three.js, React Three Fiber, and Drei.

## Run locally

Use Node.js 22 LTS (or a Node version supported by Vite 7).

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. Do not open index.html directly: this project needs Vite's server.

```bash
npm run build
npm run preview
npm run typecheck
npm run check:navigation
npm run check:ambience
npm run check:landscape
```

The production output is in `dist/`. The build now includes TypeScript checking.

## Explore

- **Overview:** drag to rotate, scroll or pinch to zoom.
- **Walk inside:** click the garden to capture the mouse. WASD or arrow keys move, Shift runs, Space jumps, E interacts with a nearby object. V switches first/third person without moving your position. Esc releases the mouse.
- **Touch:** choose Walk inside, drag the scene to look, and hold the on-screen arrows to move. Use the nearby interaction button.
- **Destinations:** Garden, Dojo, Koi pond, Bamboo, and Tea garden reposition the camera. Reset view returns to the current destination. On small screens, scroll the destination row sideways.
- **Objects:** slide the doors, ring the bell, feed the fish, read the scroll, inspect the swords, turn the bonsai pot, pour tea, and sit on a cushion or bench.
- **Settings:** day/night, ambient sound, sensitivity, quality, reduced motion, and boundary display.

Sound begins only after you enable it. Wind and rustling leaves grow louder near the pink sakura tree; flowing water and droplets grow louder near the pond. Both fade as you move away. Walking mode uses your position; overview mode uses the point the camera is looking at, so zooming out does not silence the place you are exploring. Wind, water, the bell, door slides, tea pouring, a quiet musical theme, and nearby flute phrases are synthesized with Web Audio; no audio files or service accounts are required.

Switch to **Night** using the sun/moon button for a dark blue sky, gently twinkling stars, and a moon with a soft halo and crater detail. The Garden view lowers to include the sky. High quality adds more stars; reduced motion stops twinkling. The sky and moon are generated in code, with no image download.

## What changed

The original solid building has been replaced with separate walls, a raised porch, timber framing, shoji panels, animated sliding doors, gabled roof sections, eaves, and ridge details. The room now has a correctly spaced tatami floor, a scroll, an offering table, wooden practice swords, lanterns, and cushions.

The garden includes a torii gate, stepping stones, stone lanterns, a cherry tree with falling petals, instanced foliage and bamboo, and an elliptical koi pond with modeled fish and fading ripples. Every feed shows fresh golden food flecks. Click a location in the pond to choose the feeding spot, or use Feed the koi to scatter food at a new spot. Six fish gather around separate targets for 5.5 seconds; feeding again responds immediately.

The pond now sits inside a real opening in the terrain, with sloped banks, an underwater stone bed, submerged fish, and a single transparent water surface. The old base and opaque water circle occupied exactly the same height, causing the dark radial streaks. Those overlapping surfaces have been removed.

The walkable radius is now 36 units (previously 23), giving about 2.45 times the walkable area. Follow the stone trail beyond the pond to the Tea garden, or use its destination button. Benches, a tea table, lanterns, and a breathing interaction make it a place to explore. More trees frame the extended grounds.

Grass now uses five thin, curved blades per tuft, with varied height and color, darker roots, lighter tips, and gentle wind movement. Balanced quality draws 2,400 tufts; High draws 4,600. Grass stays off the main paths, pond, dojo, and tea garden. Reduced motion freezes the wind.

Movement uses horizontal heading, consistent pointer sensitivity, wall sliding, jump gravity, and shared floor/collision data. Keyboard movement clears when focus is lost or a dialog opens. Doors cannot close on the player standing in their opening.

## A walk, a cup of tea, a place to sit

- **Garden → Guided walk** starts a slow five-stop route through the gate, dojo, koi pond, bridge, and tea garden. It pauses at each stop. Choose Continue, Pause/Resume, or Leave guide. P pauses while the mouse is captured; moving manually leaves the guide.
- **Walk inside → Third person**, or **V**, shows a simple stylized visitor built from editable geometry. Walking, turning, jumping, and sitting are driven by the existing movement state. The follow camera pulls in before the dojo or bridge blocks it.
- **Tea garden → Pour tea**, or click the teapot/table, lifts the pot and fills a cup. A short message explains when a pour is already underway. Benches have their own interaction; they no longer share the teapot handler.
- **Sit and breathe** shows the character settling onto a bench or cushion. The breathing panel stays to the side so you can see the garden. Stand up or Escape leaves the seat.
- Enable sound with the speaker. The background theme is quiet throughout the garden; flute phrases fade in near the tea garden. **Settings → Garden theme / Tea garden flute** controls each volume, including zero. These are original synthesized sounds inspired by the intended atmosphere, not recordings of traditional instruments.

Trees have smaller, irregular, smoothly shaded clusters and branching trunks. The lantern trail crosses an arched timber bridge over a shallow stream with an actual terrain opening, flowing-water sound, and animated surface streaks.

## Make it your own

| Change                                       | File                                                   |
| -------------------------------------------- | ------------------------------------------------------ |
| Camera destinations and scroll/content text  | `src/experience/config.ts`                             |
| Building dimensions, doors, roof             | `src/components/scene/exterior/DojoBuilding.tsx`       |
| Trees, gate, bell, paths and garden lanterns | `src/components/scene/Garden.tsx`                      |
| Bamboo density and height                    | `src/components/scene/exterior/BambooGrove.tsx`        |
| Fish, pond and ripples                       | `src/components/scene/exterior/KoiPond.tsx`            |
| Terrain opening, basin and grass geometry   | `src/components/scene/landscapeGeometry.ts`           |
| Grass density, variation and wind           | `src/components/scene/Grass.tsx`                       |
| Visitor appearance and articulated poses   | `src/components/VisitorAvatar.tsx`                    |
| Guided route and stop text                  | `src/experience/journey.ts`                          |
| Feeding targets and tea timing              | `src/experience/rituals.ts`                          |
| Stream and arched bridge                    | `src/components/scene/StreamGarden.tsx`               |
| Extended trail, benches and tea table       | `src/components/scene/TeaGarden.tsx`                   |
| Bonsai geometry, foliage, pot and stand      | `scripts/build-bonsai.mjs`                             |
| Bonsai loading and close-up viewer          | `src/components/scene/exterior/Bonsai.tsx`             |
| Scroll, swords, cushions and offering table  | `src/components/scene/Interior.tsx`                    |
| Shared shapes                               | `src/components/scene/Primitives.tsx`                  |
| Palette and procedural surface textures     | `src/components/scene/surfaces.ts`                    |
| Sound synthesis, melodies and volume falloff  | `src/experience/audio.ts`                             |
| Stars, moon, halo and sky gradient          | `src/components/scene/NightSky.tsx`                   |
| Day/night lighting                           | `src/components/Lighting.tsx`                          |
| Movement and nearby interaction              | `src/components/Character.tsx`                         |
| Overlay layout                               | `src/components/UserInterface.tsx` and `src/index.css` |

The new scene uses code-built geometry and local procedural surface textures. No remote photo textures or environment HDR downloads are required. The original `public/models/bamboo.glb` and the older, unused component files remain available for reference; the active scene uses lighter procedural bamboo.

For example, change the main timber colour in `palette.wood`, change the scroll's title/body in `objectInfo.scroll`, or change the garden viewpoint in `views.garden`.

World size, pond depth, tea garden position, trail points, collisions, and grass exclusion areas are in `src/experience/config.ts`. If you change them, run the navigation, landscape, and living-garden checks. Keep the pond floor below the fish and the fish below the water. The island sidewall must remain open-ended so its cap does not fill the pond opening.

## Your bonsai asset

The bonsai is already included at `public/models/dojo-bonsai.glb`. No to3D upload or account is needed to run this project. Find it to the left of the entrance steps, or choose **Garden → Inspect the bonsai**. Drag its close-up preview to look around; **Turn the pot** rotates the plant and pot while the wooden stand stays still. Reduced motion makes each turn immediate.

The GLB is self-contained, about 403 KiB, with 9 meshes and 20,948 triangles. Open it in Blender or another glTF viewer to reuse it. It was built directly from geometry; it is not an image-to-3D conversion of the reference picture.

To change the shape or colors, edit `scripts/build-bonsai.mjs`, then regenerate the included model:

```bash
npm run asset:bonsai
npm run build
```

`BONSAI` in `src/experience/config.ts` controls its garden position and walking collision. The generator uses the existing Three.js dependency and does not call an external service. The generated GLB is included with the source, so regeneration is optional.

## Replacing the visitor later

No character GLB is required for this version. `VisitorAvatar.tsx` builds the body and limbs in code, with a dark jacket, sash, trousers, and tied hair. To use a more detailed character later, replace that component with a rigged GLB and map idle/walk/sit clips to the existing player and seat state; a static unrigged model will not supply those animations by itself.

## Bringing in custom 3D assets later

1. Create or obtain a licensed glTF/GLB asset.
2. Inspect its scale and orientation in your [GLB Viewer](https://github.com/Shadhujan/GLB-Viewer).
3. Put the model in `public/models/`.
4. Use Drei's `useGLTF` and `Clone`, or [gltfjsx](https://github.com/pmndrs/gltfjsx) to turn it into an editable React component.
5. Attach an `Interactive` group for click/nearby interaction and add any necessary collision shape.

Helpful projects:

- [React Three Fiber](https://github.com/pmndrs/react-three-fiber): the React renderer already used here.
- [Drei](https://github.com/pmndrs/drei): model loading, camera controls, and other scene helpers already installed.
- [gltfjsx](https://github.com/pmndrs/gltfjsx): converts glTF assets to reusable React components.
- [glTF Transform](https://github.com/donmccurdy/glTF-Transform): a possible later asset-optimization step.

No additional ChatGPT plugin is required to run or edit this version. Image-to-3D tools are optional for more complex custom props.

## Validation and limits

See `UPGRADE_NOTES.md` for the exact verification performed and the remaining visual/device checks. This is an editable visual prototype, not a fully populated personal portfolio or a full physics engine.
