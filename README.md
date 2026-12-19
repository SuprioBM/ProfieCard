# Suprio Biswas Mugdha

A responsive profile card for a full-stack software engineer. The main card keeps the portrait, role, skills and contact actions together. A second panel holds education, projects and professional links. The portfolio button opens [Suprio's website](https://supriobiswas.me/) through a custom canvas transition.

## Run locally

Use Node.js 22 and npm. The reviewed environment used Node 22.13.1. From the repository root in PowerShell, install the locked dependencies on a fresh checkout and start development.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [localhost on port 3000](http://localhost:3000/). Stop the server with Ctrl+C before switching to the production build.

```powershell
npm.cmd run build
npm.cmd start
```

On macOS or Linux use `npm` in place of `npm.cmd`. No environment variables, data service or account are required. Use the Next.js server for evaluation. The original single-file `index.html` is an earlier offline snapshot with a smaller feature set.

## Project map and decisions

Next.js 16.5.3 and React 19.3.1 use the App Router, JavaScript and JSX. CSS custom properties define the themes. CSS Modules isolate skills and utility styles. The browser supplies Canvas 2D, Web Share, Clipboard and storage. There is no runtime animation library.

| File | Responsibility |
| --- | --- |
| `app/page.jsx`, `app/Details.jsx` | Compose server-rendered profile content and project previews. The details content passes into the interactive shell as a React node. |
| `app/profile.js` | Shared identity, projects, education and social URLs for the page and contact card. |
| `app/layout.jsx`, `app/theme.js`, `app/ThemeToggle.jsx` | Apply a theme before paint, track the system preference and remember explicit selections. |
| `app/globals.css`, `app/ProfilePanel.jsx` | Card geometry, theme colors, arrow, slide direction, dismissal and focus. |
| `app/Skills.jsx`, `app/Skills.module.css` | Category data, selection state, stack order, connected expansion and input handling. |
| `app/PortfolioLink.jsx`, `app/portfolioReveal.js` | Keep a normal anchor, prepare assets, draw the reveal and clear the overlay on cached Back navigation. |
| `app/Utilities.jsx`, `app/Utilities.module.css` | Sharing, download requests, announcements and manual copy. |
| `app/contact.vcf/route.js` | Generate a static vCard response at build time. The route owns the published phone and email. |
| `tests/qa.py` | Optional Playwright browser regression suite, separate from application dependencies. |

### Interaction model

**Theme.** On the first visit, the system preference sets the CSS palette. The toggle writes `suprio.profile.theme` to local storage and overrides subsequent system changes. Clear that key and reload to follow the system again. Blocked storage leaves the toggle usable for the current page.

**Details.** The edge button exposes its state with `aria-expanded`. Above 56rem, the foreground card shifts left and a shorter panel slides out behind it. At 56rem and below the panel slides over the stationary card. The mobile dialog makes the article inert and wraps keyboard focus. Escape, the close control and outside clicks dismiss it. Focus returns to the arrow. Both project previews share one row.

**Skills.** A single selection stores the active index and input source. The three buttons occupy one grid cell, reserving the tallest description's height. The icon moves for 520 ms. After 380 ms the same button starts widening over 580 ms. CSS handles interrupted transitions without queued JavaScript timers.

| Active | Front to back |
| --- | --- |
| Frontend | Frontend, Backend, Database |
| Backend | Backend, Frontend, Database |
| Database | Database, Frontend, Backend |

Hover starts on the visible square. The original square remains a safe area while it moves. The painted icon, expanded text and switch controls keep the preview open. Moving into blank space closes it. Tap to open, then use the switcher, close button, selected tile or an outside tap. Keyboard controls include Enter, Space, Left, Right, Home, End and Escape.

**Portfolio.** The final design replaces the earlier circular nanobot concept with irregular black hexagons. One hexagon starts at the button center for 460 ms. Neighboring cells receive related random timings, so independent clusters reveal the portrait over another 3.3 seconds. The desktop SBM watermark starts at 1024 CSS pixels. The image is a local copy of the portfolio hero. The browser may prefetch the external document. Running the destination only on navigation avoids animating two sites simultaneously.

The renderer sorts cells once per viewport size. It reuses a sprite, caches the shaded portrait and stamps completed cells into a mask. Only active cells animate individually. Each drawing buffer is capped near 1.3 megapixels and 1.25 device pixel ratio. Resizing keeps the random seed. Repeated activation is guarded. Escape skips to the destination. Reduced motion removes slide and stack transitions and bypasses the canvas. Data saving, unavailable graphics or a failed portrait decode also use direct navigation.

**Contact and résumé.** Save Contact includes education, biography, projects and social URLs in vCard 4.0. It escapes text, uses CRLF endings and folds lines at 75 UTF-8 bytes. The résumé is the supplied PDF. Downloads check the response status and file prefix before creating a temporary object URL. The interface reports a download request because browsers cannot confirm where a file was saved. Without the relevant APIs, the real file links remain usable.

**Share.** The native share sheet is preferred. Cancellation ends the action. If sharing is unavailable, the clipboard receives the URL. When copying fails, a selected text field allows manual copying. Escape returns focus to Share Profile. Local development shares the public portfolio. A public deployment shares its profile page without query parameters or fragments.

## Reproduce the QA review

Run the production server above. In a separate terminal at the repository root, use Python 3.11 and installed Google Chrome.

```powershell
python -m pip install playwright==1.63.0
python tests/qa.py chrome
```

For a focused run append `hover`, `layout`, `actions`, `navigation`, `handoff` or `fallback`. The default server is [127.0.0.1 on port 3000](http://127.0.0.1:3000/). Override `QA_URL` with a local origin ending in a slash. Navigation tests visit the real portfolio. Fault tests intercept requests in isolated browser contexts. The clipboard test uses a browser permission grant and writes the public portfolio URL.

## Observed results

The production build completed. Tests ran in headless Google Chrome on Windows using viewport and touch emulation. The suite checks console errors and uncaught page exceptions. The two forced file 404s produced expected browser resource messages. No unexpected errors were recorded in the passing runs.

| Area | Evidence |
| --- | --- |
| Layout | 320×568, 390×844, 768×1024, 844×390, 1024×768 and 1440×900. Checked document width, action bounds, tile separation, stable card height, expanded content width and side-by-side project previews. |
| Theme | System light and dark, system change, Space and click toggling, reload persistence in both directions and storage denial passed. |
| Panel | Open, close, outside dismissal, Escape, focus return, mobile Tab wrapping, desktop offset and mobile horizontal position passed. |
| Skills | All three computed stacking orders, expansion, collapse, rapid keyboard switching and mixed mouse/keyboard focus passed. Moving four pixels below the expanded content dismissed each preview. |
| Files | Chrome downloaded a 713-byte vCard and a 37,733-byte PDF. Checked contact fields, notes and line lengths. The PDF matched the supplied file byte for byte. Separately opened the two-page PDF and checked the contact details against its header. |
| Sharing | Real clipboard write and read passed. Native success and cancellation used test doubles. Disabling both APIs exposed the manual URL and Escape restored focus. |
| Faults | Invalid download bodies and forced 404s produced unavailable notices. The original contact link worked without object URLs. Reduced motion, no canvas, invalid reveal image, Escape and absent media queries reached an intercepted navigation target. |
| Links | Checked rendered destinations. Separate HTTP requests returned 200 for the portfolio, GitHub, SAAJ and Educai after redirects. LinkedIn returned 999. Its URL matches the supplied résumé and portfolio source. |
| Slow handoff | Local Chrome at 390×844 and 1280×900. With a 7.6-second delay, the overlay still covered the card at 6.9 seconds. Programmatic cancellation restored focus on mobile. Desktop completed the real navigation and returned with Back. |
| Navigation | Real portfolio navigation, duplicate activation guard and browser Back cleanup passed at the three sizes below. |

One recorded run measured intervals between animation callbacks in milliseconds. The values include scheduling delays and vary with machine load. They do not measure physical display refresh or the external website's first paint.

| Viewport | Median | 95th percentile | Longest |
| --- | ---: | ---: | ---: |
| 390×844 | 16.6 | 17.0 | 133.2 |
| 820×1180 | 16.6 | 17.0 | 33.5 |
| 1440×900 | 16.7 | 17.3 | 33.6 |

## Troubleshooting and maintenance

- **Card flashed after the last hexagons.** A forced 7.3-second navigation delay on the deployed site exposed the card at 6.8 seconds. The previous cleanup timer expired before the new document was ready. The local fix keeps the completed canvas over an opaque background through navigation, waits one frame before leaving and clears the overlay when a cached page returns. After 6.5 seconds a Return to profile button lets visitors stop a stalled navigation. Run the `handoff` test to reproduce a slow response.

- **Hover stayed open over empty space.** The grid reserves more room than the icon occupies. The fix checks visible bounds and the original square. Switching from keyboard to mouse also moves focus off hidden tiles.
- **Theme or panel fails in a restricted environment.** Storage access is guarded. If media queries are unavailable, the page starts in light mode unless a saved choice exists and uses viewport width for the panel.
- **Missing résumé.** Supply a real PDF at `public/Suprio_Resume.pdf`. Keep its filename and the utility link synchronized. Rebuild after changing profile data or the contact route.
- **Refresh visuals.** Replace `pp.jpeg` for the card. Update `public/portrait-mono.jpg` and `public/sbm-logo.jpg` when the destination branding changes. Update project screenshots in `public/projects`. Technology marks are local SVGs in `public/skills`, including [Simple Icons](https://github.com/simple-icons/simple-icons/tree/13.0.0/icons).
- **Clipboard unavailable.** Use HTTPS or localhost and check permissions. The selectable URL remains available without a clipboard grant.

## Limitations and remaining manual checks

- Test physical iOS and Android devices, Safari and Firefox, native share sheets, contact import, device PDF handling and screen readers before claiming full device coverage.
- Confirm the LinkedIn profile in a normal browser. No automated response verified the page content.
- Inspect unusual zoom levels, slow connections and low-power hardware. Geometry checks cover specific layouts and cannot rule out every visual overlap. Some frames exceeded 50 ms.
- The external site controls its own loading and intro. Prefetch is optional and a brief paint change can still occur. The latest approved transition is noncircular. If the evaluator requires the earlier single-file format or a literal circular effect, discuss the later Next.js and design decisions before submission.
