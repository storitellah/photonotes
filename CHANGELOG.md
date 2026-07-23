# Changelog

All notable changes to PhotoNotes by Storitellah.

## [1.1.0] — 2026-07-23

### Changed
- **Photographs now keep their original aspect ratio by default.** The
  image frame adapts itself to the photo's own shape inside every layout,
  so nothing is cropped on import. Choosing **Fill** still crops the photo
  to the layout slot as an explicit, reversible choice, and **Reset**
  returns to the uncropped view. The editor and all exports (JPG, PNG,
  PDF, preview) behave identically.
- **New app icon and favicon**, unique to PhotoNotes: a tilted polaroid
  photograph with a sunset scene and a handwritten note line — photograph
  plus written note. Applied to the favicon, PWA icons, maskable icon and
  Apple touch icon. The dependency-free generator is versioned at
  `icons/generate-icons.js`.
- Richer page metadata (description + Open Graph tags) so the hosted app
  (e.g. GitHub Pages) presents itself properly in searches and link
  previews.

## [1.0.0] — 2026-07-23

First release. 🎉

### Added
- Local-first photography reflection and visual journaling workspace
  (split-screen editor, reversible layout, resizable composition)
- Image import: JPG, PNG, WebP, HEIC/HEIF and TIFF (where the browser can
  decode them) via drag & drop, browse, mobile photo library and clipboard
  paste; multiple import; replace and remove
- Local EXIF reading: capture date, camera, lens, ISO, aperture, shutter
  speed, focal length
- 18 note types with distinct labels, multiple text blocks per photograph,
  per-block copy control with “Copied” confirmation
- Offline writing-prompt library across thoughts, feelings, observations,
  memory, quotes/interviews, photographer reflection and meaning, with
  “Give me another prompt”
- Gentle writing motivation: rotating encouragement, non-competitive
  milestones, all optional — no grading, ranking or scoring
- Writing tools: autosave, word/character/paragraph counts, undo/redo,
  find & replace, alignment, line and paragraph spacing, font size and
  pairing, colours, bold/italic/underline, quote style, highlight-style
  backgrounds, drop cap, column width, opacity, rotation
- Non-destructive photo positioning: drag, pinch/wheel zoom, rotate,
  flips, fit/fill/centre/reset inside a clipping frame
- 12 layouts including full-bleed overlay and floating glass card;
  26 design templates from Blank to Full-Bleed Reflection; templates never
  touch writing; apply per page or to all pages
- Multi-photo projects with filmstrip, page reorder/duplicate/delete
- Liquid Glass interface: light, dark, system theme, reduced transparency,
  reduced motion, high contrast, adjustable interface text size
- Storage on IndexedDB with autosave, project list, duplicate, backup
  export/import (single-file `.photonotes.json` including photographs),
  delete-all-data control and storage usage display
- Exports: TXT/Markdown/CSV/JSON (per block, page, project, ZIP);
  high-resolution JPG/PNG with quality control and upscale warning;
  single- and multi-page PDF (dependency-free writer); optional
  “Made with love ❤️ by Storitellah” export credit
- Workshop mode: timer, seven exercises, group formats, printable
  reflection worksheet
- Interview-ethics reminders and flexible speaker attribution
  (full name / first name / initials / role / anonymous / custom)
- Installable offline-first PWA (manifest, service worker, offline and
  update indicators, install prompt)
- Live footer clock with Storitellah credit; Support modal (Patreon,
  Ko-fi, M-Pesa); pre-filled bug-report/recommendation/feedback emails to
  hello@storitellah.com that never attach user content
- Demo project with three locally generated, licence-free images
- Documentation: README, USER-GUIDE, TEACHER-GUIDE, PRIVACY,
  INTERVIEW-ETHICS, ACCESSIBILITY, TESTING, PROMPT
