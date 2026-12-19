# AveFold profile

Use Node.js 22 and npm. In PowerShell, open this folder and run

```powershell
Set-Location "C:\Users\SUPRIO\OneDrive\Desktop\AveFold"
npm.cmd ci
npm.cmd run dev
```

Install dependencies with npm ci only on a fresh checkout or when the lockfile changes.
Visit http://localhost:3000 and press Ctrl+C in the terminal to stop development.
For a production preview, run npm.cmd run build followed by npm.cmd start.

## Editing

- app/page.jsx contains the profile and external links. Edit the three skill
  categories, technologies and descriptions in app/Skills.jsx.
- Replace pp.jpeg and rebuild to change the full-width hero photo. Both themes use the same fade from 55% to 97% of the photo height. The JPEG is served at its original quality.
- app/globals.css controls both palettes, responsive spacing and keyboard focus.
- app/layout.jsx sets the initial theme before paint. app/ThemeToggle.jsx handles interaction. Clear the suprio.profile.theme key in localStorage to follow the system again. If storage is unavailable, the choice lasts until reload.
- index.html is the original offline snapshot. Next.js does not use it or update it.

## Quick check

Load the page with system light and dark preferences in fresh browser contexts.
Tab to the toggle, press Space, reload and verify the theme persists.
Tab through Portfolio and GitHub. Check the portrait and all three skills at
320, 375, 390, 768 and 1440 CSS pixels without horizontal scrolling.

## Interactive skills

Hover over a tile or tap it to open it. The three controls beside the heading
switch categories. Move the pointer outside a hover preview, tap outside, tap
the selected tile, press Escape or use the close control to return to the row.
Keyboard users can Tab to a tile and use Enter or Space to open it. Left and
Right cycle through categories. Home and End jump to the first and last.

The selected category moves to the front. The rest keep their original order.
All three tiles share one CSS grid cell so the tallest description determines
the height even when closed. In app/Skills.module.css the stack moves for
520 ms, and the width expands for 580 ms starting 380 ms into the move.
Reduced motion disables both transitions and the text animation.

Technology marks in public/skills are local SVGs from
[Simple Icons v13](https://github.com/simple-icons/simple-icons/tree/13.0.0/icons),
plus a custom REST symbol. No icon service is needed at runtime.

## Profile details

- Edit education, professional summary, projects and social links in app/Details.jsx.
  Education and LinkedIn come from https://supriobiswas.me/.
- public/projects/saaj.jpg and educai.jpg are local 1280 × 780 homepage
  screenshots of https://saaj.men/ and https://educai.study/. Replace them
  manually to refresh the side-by-side previews.
- app/ProfilePanel.jsx manages the bottom-right arrow, Escape, and focus.
  Above 56rem the details slide out to the right. At 56rem and below,
  they slide up over the stationary card from its bottom edge.
- Check Enter and Space on the arrow, then Tab through both projects and social
  links. On mobile, verify the card stays still and Tab stays inside the open panel. Close with
  Escape or the close button and check focus returns to the arrow. Also test
  the bottom-right edge chevron, clicking or tapping outside either panel,
  and reduced-motion mode.



