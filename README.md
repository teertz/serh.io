# serh.io

Personal site of Serhii Chukhan, Founder & CEO of [Shapelab](https://shapelab.ee).

Plain static files: two HTML pages (home and `/about/`), one stylesheet and three small scripts, with no build step. The only third-party request is Google Analytics, and only after a visitor accepts. Everything that is served lives in `public/`.

## Deploying on Laravel Forge

1. Create a site for `serh.io` with project type **Static HTML**.
2. Keep the web directory as `/public` (Forge's default).
3. Install this repository (`teertz/serh.io`) and pick the branch to deploy.
4. Leave the deploy script as a plain `git pull`; nothing has to be installed or built.
5. Issue a Let's Encrypt certificate for `serh.io` and `www.serh.io`, and redirect `www` to the bare domain.

Optional: to serve the custom not-found page, add `error_page 404 /404.html;` to the site's Nginx configuration.

## Editing

- Text and links: `public/index.html` and `public/about/index.html`. The structured data for search engines is the `application/ld+json` block in each `<head>`; the Person and Organization entries are the same on both pages, so change them together and keep them in step with the visible text.
- `public/llms.txt` is a short plain-text summary for AI tools. Update it when the facts about Serhii or Shapelab change.
- Look: `public/assets/css/site.css`. Navy opening and closing screens with a near-white page between them; the colours are the variables at the top of the file, with a second set for the device's dark setting. The design is deliberately separate from the Shapelab brand.
- Motion: the navy opening shrinks into a card on scroll and the closing call screen grows out of a circle (CSS scroll-driven animations, used only where the browser supports them). `public/assets/js/site.js` adds two extras: the name's letters gain weight under the pointer, and the About statement lights up word by word. Everything is switched off for visitors who ask for reduced motion, and the page reads the same without the script.
- Portrait: `public/assets/img/serhii-chukhan-800.jpg` plus two WebP sizes. To change it, replace all three from one square photo.
- Motion: `site.js` colours the sky from the sun's height over Tallinn (try `serhSky(-5, 16)` in the browser console for dusk: sun height in degrees, hour) and leans the skyline layers with the pointer; scroll parallax is CSS scroll-driven animation in `site.css`. `scale.js` draws the 614-million-product flight with WebGL 2, only while it is on screen, and drops to a tenth of the points on phones and slow graphics cards. With reduced motion everything stands still and the text is the same.
- Portrait: the cut-out versions in `assets/img` are the original photo with its background removed.
- Analytics: Google Analytics 4, measurement ID `G-WLE0S6MVP5`, in `public/assets/js/consent.js`. It loads only after "Accept" and only on serh.io; "Cookie settings" in the footer reopens the choice. Call-booking and email clicks are sent as `book_call_click` and `email_click`.
- The main contact action is the Calendly link; it appears three times in `index.html` with `utm_source=serh.io`.
- The article list under "Writing" is hand-picked; swap entries when newer posts should lead.
- After a change, update `lastmod` in `public/sitemap.xml` and `dateModified` in the structured data.

## Credits

Bricolage Grotesque is self-hosted under the SIL Open Font License (`public/assets/fonts/OFL.txt`).
