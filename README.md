# Allvra Business Solutions — MSP Website

A static, dependency-free website for a Managed Service Provider (MSP).
Open `index.html` in a browser to preview.

## Pages
- `index.html` — Home (hero, services, stats, process, industries, case studies, CTA)
- `services.html` — Service details, pricing tiers, FAQ
- `about.html` — Mission, values, leadership, careers
- `contact.html` — Assessment request form + contact details

## Customize
- **Brand name / logo**: search & replace `Allvra Business Solutions` and the `A` logo mark.
- **Colors**: edit the variables at the top of `assets/css/styles.css` (`--brand`, `--accent`, `--navy-*`).
- **Phone / email / address**: replace the placeholder `(555)` numbers and `example.com` emails.
- **Contact form**: set `action="https://formspree.io/f/XXXX" method="POST"` on `#contact-form` (or any form backend).
- **Stats, testimonials, case studies, team, pricing**: placeholders — replace with real data.

## Deploy
Any static host works: Vercel, Netlify, Cloudflare Pages, or GitHub Pages.

## AI Automation section

The homepage `#automation` section is a live workflow engine (`assets/js/aiflow.js` + `assets/css/aiflow.css`).
Workflows are defined in `assets/js/aiflow-workflows.js` — append an object there to add a new pipeline
(steps with `kind: 'ai'` render as glowing orange AI processors). All time figures are illustrative.
