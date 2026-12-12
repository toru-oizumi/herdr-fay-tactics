# Fay Tactics Atelier

A compact original tactical scene beside real coding terminals.

![Synthetic illustration](preview.svg)

## What you see

A 350 px left column: Herdr navigation at the top, gold 19 px title, 320 × 192 gridded green highland with a rising sand path, up to eight numbered units, a 60 × 68 original pixel portrait in a navy dialogue box, and paged roster. Cream text and gold headings separate destination, message and state. The sidebar scrolls. The remaining width shows Herdr's real active tab, pane header and terminals.

## How it behaves

Blocked is `!` amber, working `◆` mint, done `✓` lavender, idle `•` grey. Unknown status is `?`. Counts never infer zero from missing reports. Clicking either a map unit or roster row checks the current local named target and tab again before agent.focus. No background timers or animation run. Native keyboard navigation remains Herdr's default global order. Roster pages contain eight units in blocked-first, then address order.

## Built from

layouts/fay-tactics-atelier.json is a root row with a fixed left column and a flexible work column. It uses shipped sheet-side, sheet-tabs and sheet-pane plus one custom mod. main.js renders, model.js projects typed host reports and validates focus membership, art.js draws original pixel rectangles. It reads spaces(), agents(), machines(), props(); its only command is agent.focus. It does not read files, fetch, run programs, or send terminal input. Herdr Pasture's public recipe was consulted only for focus behavior; no source or artwork was copied.

## Watch out

Scope defaults to the named local space Fay Tactics; a same-named tab does not qualify. More than one matching space makes scope unknown. Partial unknown reports preserve known rows but invalidate the waiting count. A stale click must not focus a departed unit. The host contract here covers only the used API and still needs native verification on new host versions. Synthetic tests do not simulate the GPU layout. The preview is an illustration, not a native screenshot.

## Done when

The common checks and negative probes pass. A native check and visual inspection show the map, portrait, dialogue and real terminal. With a disposable personal reporting agent, click the unit and confirm the target tab, pane and keyboard focus. Record which native checks actually ran rather than treating mocks as proof.
