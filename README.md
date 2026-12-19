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
Tab through Visit Portfolio and the profile details arrow. GitHub and LinkedIn
are in the details panel. Check the portrait and all three skills at
320, 375, 390, 768 and 1440 CSS pixels without horizontal scrolling.

## Profile actions

The three controls below Visit Portfolio are in app/Utilities.jsx.

- Save Contact uses /contact.vcf. The static route in app/contact.vcf/route.js
  formats vCard 4.0 with UTF-8 folding and CRLF endings. Update the phone and
  email there when they change. app/profile.js supplies the shared display name,
  role, social links, projects, education and professional summary.
- Share Profile uses the deployed page URL without query or fragment. On
  localhost, local hostnames and IP addresses it shares the public portfolio.
  Native sharing requires browser support. Clipboard copy and a selectable URL
  provide fallbacks. Cancellation never writes to the clipboard.
- Résumé uses public/Suprio_Resume.pdf, verified against the original at
  https://supriobiswas.me/Suprio_Resume.pdf. Replace it with an updated PDF
  when needed. Download feedback confirms a request, not a completed disk save.

Test both downloads, open the PDF and check the vCard notes. Try sharing on a
secure origin, cancelling, then disabling clipboard access. Check that a
missing file produces feedback instead of downloading an error document.

## Portfolio navigation

The Visit Portfolio anchor in app/PortfolioLink.jsx links directly to
https://supriobiswas.me/. Hover, keyboard focus or touch-device idle time
warms the photo and requests document prefetch. Browsers can ignore this
hint. Unused previews expire after 20 seconds. The destination runs only once,
on top-level navigation, so its intro and scripts do not compete with the reveal.

app/portfolioReveal.js opens one hexagon at the button center over 460 ms.
Clusters of black hexagons open independently over 3.3 seconds. Each visit
uses a fresh random seed to vary the pattern. The canvas uses
a cached sprite and a shaded copy of public/portrait-mono.jpg from the portfolio.
At desktop widths (1024 CSS pixels and up), public/sbm-logo.jpg adds the
portfolio's left watermark at 30% opacity. Slow logo loads are skipped to
keep the reveal moving. Refresh these assets if the portfolio hero changes.
Resize rebuilds the crop and sorted cell list using the same seed.
Finished tiles accumulate in a cached mask. Only animated tiles need
individual draw calls each frame.
The drawing buffer is capped at 1.25 device pixel ratio and about 1.3 megapixels.

Reduced motion, reported data saving, missing canvas or disabled JavaScript
use the direct link. Escape skips the effect. A failed photo decode or more
than 1.2 seconds waiting for it triggers navigation. A separate timeout handles
paused frames. Page exit clears timers, listeners and the overlay.

To check the transition, test tap, click, keyboard activation, repeated clicks,
resize, Escape, reduced motion and browser Back. Confirm navigation to the
root URL on phone, tablet and desktop. The destination controls its own first
paint and intro. Network delays or a brief change in brightness can still occur.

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



