# Upgrade notes

Based on the supplied ZIP and GitHub main commit `0e0b4333ac53891280639b347afd49d646a6ffd9`. The repository main commit matched the uploaded archive at inspection time.

## Scope

This is a substantial visual and interaction pass. Dependencies and package-lock.json are preserved. Build now runs TypeScript first, and a small navigation regression script is included.

No GitHub commits, pushes, or live deployments were made. The archive contains the updated source and a separate patch under `upgrade/`.

## Verified in this environment

- TypeScript project checking.
- Production Vite build.
- Navigation regression checks for every destination spawn, the open entrance route, closed doors, side/back walls, the pond, the walking boundary, and entrance floor height.
- Changed-file diff and production asset references.

## Not yet verified in a browser

Visual appearance, mouse capture, audio playback, touch gestures, GPU performance, WebGL recovery, and screen-reader interaction were not exercised in a browser during this pass. A successful build is not a substitute for those checks.

Please try the following on desktop and an actual phone:

1. Rotate/zoom the overview and visit all four destinations.
2. Walk from the gate into the hall. Close/open the doors, then try passing through a wall or into the pond.
3. Ring the bell with sound off and on. Mute again.
4. Feed the koi and watch them gather, then return to their paths.
5. Read the scroll and start/end a breathing session. Confirm Escape and focus return.
6. Change quality and reduced motion. In walking mode, switch tabs and verify movement stops.

## Practical limitations

- The default camera is an orbit overview. It may pass through architecture when manually orbiting very close; first-person movement has wall and pond collision.
- Collision covers the building walls, doors, pond, bell stand, and world edge. Trees, cushions, the gate, and other small decorations do not have full physics colliders.
- Balanced quality limits resolution and shadow size; frame rate still depends on device/GPU.
- New assets are editable React/Three.js geometry, not standalone exported GLB files.
- The scroll contains starter text to customize. No invented personal portfolio claims were added.
- The old unused component files still contain their original texture URLs and sample code. They are not imported by the new active scene.
- The original bamboo GLB is retained, but is not loaded by the new scene.

## Optional tooling

The project already includes Three.js, React Three Fiber, Drei, GSAP, and Lucide. No additional package was needed for the new scene.

A to3D integration was found as an optional way to turn reference images into simple glTF models; it was not installed or used in this pass. For richer models, a future asset pass can import licensed GLBs and optimize them with gltfjsx/glTF Transform. Asset scale, material consistency, and mobile performance should be checked after each import.
