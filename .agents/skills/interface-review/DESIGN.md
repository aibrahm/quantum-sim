# quantum-sim interface

Use `frontend/src/index.css` as the implementation reference. Keep Space Grotesk, charcoal instruments, warm paper and orange interaction cues. Use course codes in addition to colour. Keep measurement columns aligned. Test Run, the picker, no matching plans and week changes.

## Tokens and layout

- Reuse the project colour variables, brand fonts and focus treatment. Body text 16px or larger, secondary labels 14px, dense axis labels 12px minimum. Prefer tabular numerals for measured values. Keep meaningful text at 4.5 to 1 contrast.
- Use a 4px unit. Allow 4–8px between a label and its value, 12–16px between siblings and 24–48px between groups. Give independent touch actions a 44px target. Keep controls aligned across states.
- Use 16px phone gutters where possible. Collapse supporting panes before controls collide. Maintain existing project breakpoints. Verify the smallest supported width with longer labels.
- Prefer whitespace to dividers. Use 4px corners on compact controls, existing larger radii only for floating surfaces. Keep shadows for overlays. Avoid decorative cards, eyebrow labels and consecutive separators.
- Keep feedback within 120–180ms and respect reduced motion. Preserve visible focus and reserve space for state changes.

## Local verification

Build or start with `cd frontend && npm run build:demo && node scripts/walk.mjs`. Review these paths under the local base URL.

/quantum/ /quantum/#planner /quantum/#search /quantum/#noise /quantum/#hydrogen
