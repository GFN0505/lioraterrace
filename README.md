# Liora Terrace

Website for Liora Terrace, short-let studio apartments off Adonai Drep Road, Jos, Plateau State.

Plain HTML, CSS and JavaScript. No build step and no dependencies.

## Files

```
index.html        page content and structure
css/styles.css    all styling (colours and fonts are set at the top)
js/main.js        hero slideshow, booking form, gallery viewer, mobile menu
images/           photos and favicon
```

## Editing common things

All of these are at the top of `js/main.js`:

- **Nightly rate**: `RATE`. Also update the three `₦55,000` labels in `index.html`.
- **WhatsApp number**: `WHATSAPP`. The `wa.me/2347025150660` links in `index.html` use the same number.
- **Booking link**: `BOOKING_URL`. While it is `null`, the booking form opens WhatsApp with the guest's dates and guest count pre-filled. When you have a booking page, set it to a function that returns that page's URL (there's an example in the comment).
- **Hero photos**: `HERO_SLIDES`. With two or more photos, the hero turns into a slideshow with dots.
- **Gallery photos**: `GALLERY`.

### Adding or swapping photos

1. Save the photo to `images/` (JPG or WebP, ideally 1600px or less on the long side).
2. Add a line to `GALLERY` (or `HERO_SLIDES`) in `js/main.js`, for example:
   `{ src: 'images/pool.jpg', alt: 'Short description of the photo for screen readers' },`

In `HERO_SLIDES`, `pos` controls which part of a photo stays visible when it's cropped to the wide hero. Raise the percentage to show more of the lower part of the photo, which moves the subject up the screen.

## View it locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy

GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.

## Credits

Fonts: Cormorant Garamond and Manrope from Google Fonts, under the SIL Open Font License 1.1.
