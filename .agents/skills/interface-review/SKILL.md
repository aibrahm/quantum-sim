---
name: interface-review
description: Use for frontend design, styling, responsive layouts, controls and visual regression checks in this repository. Includes project tokens and local browser review.
---

# Interface review

1. Read DESIGN.md next to this file and inspect the target stylesheet. Follow existing components and the local deslop-ui guidance. Preserve author copy, artwork and behaviour. Capture the old state first.
2. Use [Apple layout](https://developer.apple.com/design/human-interface-guidelines/layout) for hierarchy and safe areas, [Material adaptive layouts](https://m3.material.io/foundations/layout/canonical-layouts) for pane placement, [Fluent spacing](https://fluent2.microsoft.design/layout) for proximity and [Carbon spacing](https://carbondesignsystem.com/building-blocks/foundations/spacing/overview/) for dense data. Select the guidance appropriate to the screen.
3. Edit source. Rebuild static exports and synchronise portfolio copies when available. Keep independent site and embedded paths working.
4. Start the local app or serve the build under its configured base path. With Python Playwright and Chromium, run the following from the repository root. Replace the address and add each affected route as a separate argument. Quote URLs with query parameters.

```sh
python .agents/skills/interface-review/check.py --out /tmp/review 'main=http://127.0.0.1:8000/'
```

5. Inspect the PNGs at 320, 390, 768 and 1320px. The script flags HTTP failures, page errors, document overflow and missing first focus. Manually check clipped text, rhythm, reading order, keyboard focus, hover, disabled states, empty states, reduced motion and mobile controls. Check sticky navigation while scrolled and normal motion separately. Fix failures at the source, rerun and compare. Report anything untested. Keep private data out of screenshots.
6. Share desktop and mobile pictures before publishing. Never treat the review script as deployment approval.

## Review passes

Use these local skills alongside DESIGN.md. Keep the existing Swiss typography, the product's identity and the user's brief as the deciding criteria.

1. Read ../design-anti-slop/SKILL.md in review mode. Identify the primary task and remove generic structure that hides it.
2. Use ../no-slop-ui/SKILL.md for tables, controls, state changes and smaller screens. Keep primary actions reachable and align comparable data.
3. Apply ../emil-design-eng/SKILL.md and ../review-animations/SKILL.md. Check interruption, direct manipulation, keyboard feedback and reduced motion.
4. Critique the rendered result with ../impeccable/SKILL.md and its craft-floor reference. Correct the highest-impact legibility and interaction problems, then repeat the visual checks above. Use only synthetic content for private pages.

Installed sources (GitHub revisions) include prathameshagrawal/design-anti-slop 5937afd (MIT per its README), LeoStehlik/no-slop-ui 50a6a72, emilkowalski/skills 82d613b (web motion modules alongside the existing design skill) and pbakaus/impeccable dc775df.
