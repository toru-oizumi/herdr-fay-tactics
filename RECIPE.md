# Fay Tactics Atelier — late-16-bit visual review

A richly shaded original highland and a large expressive teal-haired strategist beside the real active terminal. This is a review proposal, not a newly installed or native-verified theme.

![Shared-scene synthetic illustration](preview.svg)

## What you see

A 640 px scrollable left column: a gold title on navy, a 576×432 forest/river/bridge/cliff terrain plate, numbered live units, a 224×224 upper-bust portrait with a turquoise diamond hair ornament, and a double navy/gold dialogue frame beside her. The lower roster keeps the existing pagination and explicit status labels. The flexible right column remains Herdr's native active tab, headers and terminals.

The terrain uses a 288×216 original indexed pixel plate; the portrait uses a 128×128 transparent plate. Both were newly generated and converted, without importing pixels from the private reference. Small gold rules and inset corners separate the regions. The board grid is subtle rather than a flat checkered lawn. The shared scene is currently 640×1106 for the four-agent fixture and grows/scrolls for more visible rows.

## How it behaves

Existing rules stay: exact named local space, blocked-first then address order, eight units per page, recognized status labels and colors, current-scope revalidation before agent.focus, and unknown counts for incomplete reports. No new unit role, movement, assignment or waiting-state behavior was added. The next-agent order stays global and unchanged. Status words and click identities come from model.js, not painted text in the artwork.

## Built from

The root row's left column is 640 px; the right-side terminal tree is retained. art-data.js supplies original palettes and run-length pixels, art.js turns them into merged rectangles, and scene.js supplies one ordered presentation model. main.js renders it natively. scripts/preview.mjs exports that exact scene, with a separately labeled synthetic terminal for review. The mod's only command remains agent.focus. There is no network, process execution, file reading or terminal input in the mod.

## Watch out

This revision was not installed or visually checked on Mac. The native rectangle fallback is detailed and requires performance profiling before adoption; the PNG does not establish GPU smoothness or keyboard focus. Font metrics can differ. Preserve the existing target/focus behavior while reviewing the appearance. A same-named tab does not qualify as a target space. Do not copy the private reference into this repository. See docs/ART.md for provenance and conversion details.

## Done for this review

The same fixture, palette and geometry render in the synthetic/native adapters; scope/focus tests and all development gates pass; the mobile PNG is visually inspected; a review PR records remaining native checks. Native adoption, state-specific specification work and a default-branch merge are later decisions with the owner.
