# Apex Managed IT — MSP Website

A static, dependency-free website for a Managed Service Provider (MSP).
Open `index.html` in a browser to preview.

## Pages
- `index.html` — Home (hero, services, stats, process, industries, case studies, CTA)
- `services.html` — Service details, pricing tiers, FAQ
- `about.html` — Mission, values, leadership, careers
- `contact.html` — Assessment request form + contact details

## Customize
- **Brand name / logo**: search & replace `Apex Managed IT` and the `A` logo mark.
- **Colors**: edit the variables at the top of `assets/css/styles.css` (`--brand`, `--accent`, `--navy-*`).
- **Phone / email / address**: replace the placeholder `(555)` numbers and `example.com` emails.
- **Contact form**: set `action="https://formspree.io/f/XXXX" method="POST"` on `#contact-form` (or any form backend).
- **Stats, testimonials, case studies, team, pricing**: placeholders — replace with real data.

## Deploy
Any static host works: Vercel, Netlify, Cloudflare Pages, or GitHub Pages.
