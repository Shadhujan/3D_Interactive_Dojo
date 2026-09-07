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
```

The production output is in `dist/`. The build now includes TypeScript checking.

## Explore

- **Overview:** drag to rotate, scroll or pinch to zoom.
- **Walk inside:** click the garden to capture the mouse. WASD or arrow keys move, Shift runs, Space jumps, E interacts with a nearby object. Esc releases the mouse.
- **Touch:** choose Walk inside, drag the scene to look, and hold the on-screen arrows to move. Use the nearby interaction button.
- **Destinations:** Garden, Dojo, Koi pond, and Bamboo reposition the camera. Reset view returns to the current destination.
- **Objects:** slide the doors, ring the bell, feed the fish, read the scroll, inspect the swords, and sit on a cushion.
- **Settings:** day/night, ambient sound, sensitivity, quality, reduced motion, and boundary display.

Sound begins only after you enable it. The wind and bell are synthesized with Web Audio; no audio files or service accounts are required.

## What changed

The original solid building has been replaced with separate walls, a raised porch, timber framing, shoji panels, animated sliding doors, gabled roof sections, eaves, and ridge details. The room now has a correctly spaced tatami floor, a scroll, an offering table, wooden practice swords, lanterns, and cushions.

The garden includes a torii gate, stepping stones, stone lanterns, a cherry tree with falling petals, instanced foliage and bamboo, and an elliptical koi pond with modeled fish and fading ripples. Fish gather for seven seconds when fed.

Movement uses horizontal heading, consistent pointer sensitivity, wall sliding, jump gravity, and shared floor/collision data. Keyboard movement clears when focus is lost or a dialog opens. Doors cannot close on the player standing in their opening.

## Make it your own

| Change                                       | File                                                   |
| -------------------------------------------- | ------------------------------------------------------ |
| Camera destinations and scroll/content text  | `src/experience/config.ts`                             |
| Building dimensions, doors, roof             | `src/components/scene/exterior/DojoBuilding.tsx`       |
| Trees, gate, bell, paths and garden lanterns | `src/components/scene/Garden.tsx`                      |
| Bamboo density and height                    | `src/components/scene/exterior/BambooGrove.tsx`        |
| Fish, pond and ripples                       | `src/components/scene/exterior/KoiPond.tsx`            |
| Scroll, swords, cushions and offering table  | `src/components/scene/Interior.tsx`                    |
| Shared shapes, palette and surface textures  | `src/components/scene/Primitives.tsx`                  |
| Day/night lighting                           | `src/components/Lighting.tsx`                          |
| Movement and nearby interaction              | `src/components/Character.tsx`                         |
| Overlay layout                               | `src/components/UserInterface.tsx` and `src/index.css` |

The new scene uses code-built geometry and local procedural surface textures. No remote photo textures or environment HDR downloads are required. The original `public/models/bamboo.glb` and the older, unused component files remain available for reference; the active scene uses lighter procedural bamboo.

For example, change the main timber colour in `palette.wood`, change the scroll's title/body in `objectInfo.scroll`, or change the garden viewpoint in `views.garden`.

If you change building or pond dimensions, update the matching collision definitions in `config.ts` and run the navigation checks.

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
