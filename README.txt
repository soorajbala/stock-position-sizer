STOCK POSITION SIZER — ANDROID PWA

This is a Progressive Web App. It is designed for Android phones and can be
installed from Chrome as an app. It also works offline after the first visit.

IMPORTANT: A PWA must be served from an HTTPS website (or localhost). Opening
index.html directly from a ZIP/file manager will NOT enable PWA installation
or offline service-worker support.

EASIEST FREE HOSTING: GITHUB PAGES
1. Extract this ZIP.
2. Sign in to GitHub and create a new PUBLIC repository, e.g. stock-position-sizer.
3. Upload all files and folders from this extracted package to the repository root.
   Make sure index.html, app.js, sw.js and manifest.webmanifest are at the root.
4. In the repository, open Settings > Pages.
5. Under Build and deployment, choose Deploy from a branch, select main and /(root),
   then Save.
6. Wait for GitHub Pages to publish. Open the Pages URL on your Android phone in Chrome.
7. In Chrome, tap ⋮ > Install app (or Add to Home screen).
8. Open the installed app once while online. It will then be available offline.

PRIVACY
No login, tracking, API calls or data transmission. Calculations run locally.

CALCULATION
Final quantity is the lower of the risk-budget quantity and estimated
leverage/margin quantity. Fees, taxes, slippage, gaps, lot sizes and actual
broker margin rules are not included. Confirm with your broker before trading.
