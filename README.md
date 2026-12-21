# Allvra Business Solutions — Website

A static one-page site. Serve the folder with any static server (for example `python3 -m http.server`) and open `index.html`.

## Sections
1. **Loader**: the Allvra mark draws itself (left side, base, right side, then the inner mountain), the name fades in letter by letter, and the page shows through.
2. **Hero**: notched panel with a live Three.js field of digits where falling streams of numbers send out ripples (`assets/js/digits.js`), a side rail, pill navigation, the headline, the "Explore Your Data" widget and the "Increased Revenue" card (01/02/03 switch the stat).
3. **Advantage**: the heading stays at the top while three cards slide up and stack (pinned on desktop, sticky on phones).
4. **Our Work**: a 3D curved carousel of the 8 install photos (`assets/img/work-*.webp`). It auto-advances every 3s, pauses on hover, and can be dragged, swiped or stepped with the arrows. With reduced motion it is a flat scrollable row.
5. **Contact**: "Let's Get In Touch" band.

## Files
- `assets/css/site.css`: all styles. Sizes are in `rem`, and 1rem = 10px on a 1440px-wide screen (it scales with the window on desktop).
- `assets/js/site.js`: loader, intro, scroll animations (GSAP + ScrollTrigger + Flip) and smooth scrolling (Lenis).
- `assets/js/digits.js`: hero 3D background (digit field with ripples).
- `assets/img/`: install photos (`work-*.webp`), video posters and the remaining 3D renders.
- `assets/video/`: the looping card videos.
- `assets/vendor/`: GSAP 3.12.7, Lenis 1.1.20, Three.js r160.

## Placeholders to replace
- Phone `+1 555 555 0123` and email `hello@example.com` (contact band).
- Stats and claims: 20% / 35% / 48%, "Revenue boost of 30%", 30%, 78%, "Since 2015".
- Case study names in the gallery.

## Accessibility
Reduced-motion users get no loader, no smooth scrolling and a static card list. The page also works without JavaScript.
