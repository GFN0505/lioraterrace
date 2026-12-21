# Liora Terrace

Website for Liora Terrace, short-let studio apartments off Adonai Drep Road, Jos, Plateau State.

Plain HTML, CSS and JavaScript. No build step and no dependencies.

## Files

```
index.html             page content and structure, plus business details for Google
css/styles.css         all styling (colours and fonts are set at the top)
js/main.js             settings, photo lists, hero slideshow, mobile menu
js/effects.js          scroll reveals (incl. Safari/Firefox fallback), live Jos weather and time,
                       count-ups, card tilt, review marquee, menu highlighting, install button
js/booking.js          date calendar, guest stepper, total, WhatsApp message, mobile bottom bar
js/gallery.js          gallery filters, photo viewer with thumbnails and zoom
js/tour.js             video tour player
images/                photos; images/sm/ holds 480px-wide copies used for gallery tiles
video/tour.mp4         the video tour (no sound track)
icons/                 app icons for "Add to Home Screen" / install
manifest.webmanifest   app name and colours for installing
sw.js                  offline support
```

## Editing common things

All of these are at the top of `js/main.js`:

- **Nightly rate**: `RATE`. Also update the three `₦55,000` labels in `index.html`.
- **WhatsApp number**: `WHATSAPP`. The `wa.me/2347025150660` links in `index.html` use the same number.
- **Booking link**: `BOOKING_URL`. While it is `null`, the booking form opens WhatsApp with the guest's dates and guest count pre-filled. When you have a booking page, set it to a function that returns that page's URL (there's an example in the comment).
- **Hero photos**: `HERO_SLIDES`. With two or more photos, the hero turns into a slideshow with dots.
- **Gallery photos**: `GALLERY`. Each photo has a `tag` of `day`, `night` or `studio`, which sets the filter it appears under.

### Adding or swapping photos

1. Save the photo to `images/` (JPG, ideally 1600px or less on the long side).
2. For gallery photos, also save a smaller copy with the same name in `images/sm/`. On a Mac:
   `sips -Z 640 -s formatOptions 70 images/pool.jpg --out images/sm/pool.jpg`
3. Add a line to `GALLERY` (or `HERO_SLIDES`) in `js/main.js`, for example:
   `{ src: 'images/pool.jpg', tag: 'day', alt: 'Short description of the photo for screen readers' },`

In `HERO_SLIDES`, `pos` controls which part of a photo stays visible when it's cropped to the wide hero. Raise the percentage to show more of the lower part of the photo, which moves the subject up the screen.

### Video tour

The room buttons beside the video jump to a point in it. If you replace the video, update the `data-t`
times (in seconds) on the `.chapter` buttons in `index.html`. The site plays it muted with no sound controls;
remove the sound track from any new video before adding it.

### After changing files

Browsers and the offline copy cache the site. When you change CSS or JavaScript, raise the `?v=5` number
on the links in `index.html` and the same numbers plus `VERSION` in `sw.js`.

### Your own domain

The live site is https://www.lioraterrace.com, hosted on Vercel, which redeploys automatically on every push to
`main` (lioraterrace.com redirects to www). At Namecheap the DNS has an `A` record on `@` pointing to Vercel
(216.198.79.1) and a `CNAME` on `www` pointing to Vercel's address; nothing else on `@` or `www`. The github.io copy
still works and points search engines to the www address. If the address ever changes, update the `og:url`,
`og:image` and canonical links and the `url` and image links in the business details (`application/ld+json`).

### Ad tracking (Meta Pixel and Google Ads)

Put your IDs in `js/main.js` (`META_PIXEL_ID`, `GOOGLE_TAG_ID`, `GOOGLE_ADS_LEAD`). Nothing loads while they are
`null`. Once set, visitors see a short cookie notice and the tags load only if they choose OK (`js/track.js`).
Events: **Lead** / `generate_lead` (plus the Google Ads conversion) when someone sends a WhatsApp booking request with
dates, **Contact** / `contact` for other WhatsApp or phone taps, and **ViewContent** / `view_tour` when the video plays.
`privacy.html` explains this to visitors and lets them change their choice.

## View it locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Add `?fallback` to the address to preview the Safari/Firefox scroll effects
in Chrome. Note: this simple server can't skip around inside the video, so the room buttons only work on the live site.

## Deploy

GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.

## Credits

Fonts: Cormorant Garamond and Manrope from Google Fonts, under the SIL Open Font License 1.1.
