# Otto Mahjong: standing design and QA chart

## Scope
Vignette landing page, plain HTML/CSS/JavaScript, Three.js and GSAP. Mobile first; desktop and reduced-motion layouts also required. Primary tasks: understand the product and its construction, explore the tile artwork, and reach confirmed purchase information.

## Accepted brand decisions
- Original Otto marks and approved SVGs only. No competitor artwork, photography, or packaging represented as Otto product.
- Ivory, midnight navy, warm clear acrylic, bronze underlay; approved exterior geometry 22.225 x 31.75 x 14 mm, 2 mm corner radius and bevel, three equal layers. Rendering recess depths are not manufacturing dimensions.
- Jost and Cormorant Garamond, warm directional studio lighting, editorial spacing. Existing tracked chapter labels are intentional.
- Existing hero interaction, orbital handoff and native scroll release are protected. On mobile keep tile silhouettes clear of the logo.
- No invented product contents, testimonials, price, purchase destination or packaging specifications.

## Required review for every code change
Apply the user-supplied unslop-anything v3.4.1 (source snapshot d215579afbd14c100fc141a4fc18e7abf2278164). Read SKILL.md, reference/web.md and reference/profiles.md. Use treat for approved changes, scan for code-only checks. Preserve the brand and avoid unrelated refactors. Run the static detector on changed website sources, triage hits in context; inspect actual Playwright captures and verify mobile layout and interactions. Report unresolved findings and untested dimensions rather than declaring success prematurely.
