# Ember Forge 1 — Design handoff
## Objective
Reimagine HLJ Capital Advisors' AI Infrastructure Comps website as a premium robotic financial command console. Inspired by the Protoss Purifier aesthetic: warm ivory ceramic armor, machined titanium, graphite glass and glowing molten amber energy. The result should be a functional investment research platform, not a static illustration.
## Existing application
- Landing: /index.html; modules: /colo/index.html, /neocloud/index.html, /btm-power/index.html.
- Native HTML/CSS/JS; Chart.js 4.4.1 and D3 7.9.0. Existing inline datasets and calculation code must be preserved.
- Existing skin ID `ember1`, display name Ember Forge 1. Preserve the current selector, alternative skins, localStorage keys, hash handover and density settings.
- Existing theme is already implemented, but needs significant visual refinement, particularly sculptural geometry and coherent amber energy. Do not add a duplicate skin.
## Visual direction
- Color palette: ivory #F5F0E4, titanium #9C9992, graphite #242426, near-black #101113, ember #FF8A1F, hot core #FFD394. Reserve additional hues for semantic and chart-series distinctions.
- Layered ivory armor, titanium bevels, recessed charcoal screens. Combine curved organic contours with sharply chamfered mechanical corners. Amber channels should look embedded in hardware rather than neon outlines on every element.
- Use custom scalable SVG armor, emblem, energy channels and sector glyphs; CSS for interaction, responsive panel surfaces and states. Generate raster assets where they add genuine value. Avoid using a full dashboard screenshot as a background.
- Crown/crest motif with an amber crystal core, deliberate visual hierarchy, subtle mechanical movement and restrained glow. Make the landing page an immersive command center with clear links to the three sectors. Preserve all existing alternative skins.
- Prioritize institutional/Bloomberg-level information density and legibility. Avoid oversized ornamental frames, excessive whitespace and decorative overlays that obscure data or controls. Use tabular numerals; avoid excessive glow on text.
## Engineering and review
1. Inspect current branch and existing Ember Forge implementation. Read the user-supplied reference artwork when available (original Purifier console and Bloomberg terminal concepts).
2. Build reusable visual layer in assets/; keep styles scoped to html[data-skin="ember1"], preserve chart palettes and behavior across other themes. Do not rewrite or invent financial data.
3. Upgrade landing and all three modules consistently; preserve filters, sortable tables, map interactions, chart maximization, cross-selection, inspector, heatmaps, density, sharing and sources.
4. Respect keyboard focus, reduced-motion settings, mobile responsiveness and existing safe-area behavior. Use pointer-events:none on purely decorative elements.
5. Test desktop and mobile browser layouts, all skins, theme switching and representative financial/interactive regression cases. Capture screenshots; document limitations and any changes to analytical code (prefer none).
6. Work on ember-forge-1, review diff, open PR against main. Do not merge or deploy without user approval.
## Reference artwork
Original generated Purifier and Bloomberg mockups are in the originating ChatGPT conversation; the full-resolution binaries have not yet been copied into the repository. Treat all numerical values in mockups as illustrative only, never as source data. Once supplied, store artwork in this design directory for future iterations.
