# quantum-sim interface

Use `frontend/src/index.css` as the implementation reference. Keep the shared Helvetica stack, charcoal instruments, warm paper and orange interaction cues. Use course codes in addition to colour. Keep measurement columns aligned. Test Run, the picker, no matching plans and week changes.

## Swiss layout

Use Helvetica Neue, Helvetica, then the bundled TeX Gyre Heros for interface text. Keep code monospace and preserve original marks. Align titles and first columns to shared left edges. Use a consistent baseline for labels and values. Size columns by content, align quantities at the right and group actions by proximity. Use a limited type scale and avoid decorative lines. On small screens show the primary task first.

## Secondary information

Give each screen one identifying title or brand mark. Avoid small grey explanations, subtitles or metrics stacked under headings, results and controls. Remove restatements. Put actionable information in the relevant control or aligned data row. Keep occasional details inside a relevant disclosure. Preserve visible form labels, errors, units and accessible names.

## Tokens and layout

- Avoid middle dots and bullets between labels, actions and metadata. Use separate aligned fields, whitespace or natural wording.

- Reuse the project colour variables, brand fonts and focus treatment. Body text 16px or larger, secondary labels 14px, dense axis labels 12px minimum. Prefer tabular numerals for measured values. Keep meaningful text at 4.5 to 1 contrast.
- Use a 4px unit. Allow 4–8px between a label and its value, 12–16px between siblings and 24–48px between groups. Give independent touch actions a 44px target. Keep controls aligned across states.
- Use 16px phone gutters where possible. Collapse supporting panes before controls collide. Maintain existing project breakpoints. Verify the smallest supported width with longer labels.
- Prefer whitespace to dividers. Use 4px corners on compact controls, existing larger radii only for floating surfaces. Keep shadows for overlays. Avoid decorative cards, eyebrow labels and consecutive separators.
- Keep feedback within 120–180ms and respect reduced motion. Preserve visible focus and reserve space for state changes.

## Local verification

Build or start with `cd frontend && npm run build:demo && node scripts/walk.mjs`. Review these paths under the local base URL.

/quantum/ /quantum/#planner /quantum/#search /quantum/#noise /quantum/#hydrogen
