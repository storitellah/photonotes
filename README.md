# PhotoNotes by Storitellah

**A private, local-first photography reflection and visual journaling tool.**
Write what the photograph cannot show.

Made with love ❤️ by [Storitellah](https://storitellah.com)

---

## What is PhotoNotes?

PhotoNotes helps photography students, workshop participants, documentary
photographers and visual storytellers preserve the thoughts, feelings,
opinions, memories, quotes, conversations and observations connected to
their photographs.

It is **not** a caption-writing tool. It is a calm creative space for:

- Personal reflections, thoughts, feelings and opinions
- Memories, observations and open questions
- Quotes, interview snippets and conversations
- Field notes and context around the photograph
- What happened before and after the image was made
- What the photographer wishes the viewer could know

Writing can sit beside, above, below or over the photograph using
professional design templates, and can be exported as text alone or merged
with the image into a polished visual composition.

## Highlights

- 🖼 **Import photographs** — JPG, PNG, WebP, plus HEIC/HEIF and TIFF where
  the browser can decode them. Drag & drop, browse, or paste.
- ✍️ **18 note types** — reflection, thought, quote, interview snippet,
  memory, observation, question, field note, and more. Multiple text blocks
  per photograph.
- 💡 **Built-in writing prompts** — an offline prompt library with a
  “Give me another prompt” button. No AI, no internet needed.
- 🎨 **26 design templates** and **12 layouts** — from Reflection Journal to
  Magazine, Exhibition, Polaroid Journal and Full-Bleed Reflection.
  Switching templates never touches your writing.
- 🔍 **Non-destructive photo positioning** — photographs keep their
  original aspect ratio by default (the frame adapts to the photo, no
  cropping); drag, zoom, rotate, flip, and opt-in fit/fill inside a
  clipping frame. Your original file is never altered.
- 📤 **Rich export** — TXT / Markdown / CSV / JSON text export, per block,
  per page or per project; high-resolution JPG/PNG; single- and multi-page
  PDF; full project backup as one file; ZIP packages.
- 📱 **Installable PWA** — works fully offline on Windows, macOS, iPad,
  iPhone, Android phones and tablets.
- 🧊 **Liquid Glass interface** — light and dark, with reduced-transparency,
  reduced-motion and high-contrast modes.
- 🏫 **Workshop mode** — timed writing exercises, group formats and a
  printable reflection worksheet for teachers and facilitators.
- 🔒 **Private by design** — no account, no uploads, no analytics, no
  trackers. Everything stays on your device. See [PRIVACY.md](PRIVACY.md).

## Running PhotoNotes

PhotoNotes is a static web app with **no build step and no dependencies**.

```bash
# any static file server works, e.g.:
python3 -m http.server 8000
# then open http://localhost:8000
```

Or deploy the repository as-is to GitHub Pages, Netlify, or any static
host. Serving over HTTPS (or localhost) enables the service worker, offline
mode and installation as an app.

### Installing as an app

Open PhotoNotes in a modern browser and use the browser's *Install* /
*Add to Home Screen* option (or the “Install app” link in the footer when
offered). After installation the core application works without internet.

## Repository structure

```
index.html            App shell
styles/main.css       Liquid Glass design system
src/                  Application modules (ES modules, no build step)
  app.js              Entry point and UI wiring
  state.js            Project model, undo/redo, autosave
  editor.js           Live composition editor
  layout.js           Shared layout geometry (editor + export parity)
  export.js           Canvas renderer, TXT/MD/CSV/ZIP exports
  pdf.js              Dependency-free multi-page PDF writer
  exif.js             Minimal local EXIF reader
  ui.js               Toasts, modals, footer clock
  modals.js           Export / settings / workshop / feedback dialogs
storage/db.js         IndexedDB storage (projects + image blobs)
templates/            Note types, layouts, page formats, design templates
prompts/              Offline writing-prompt library
demo-projects/        Demo project with locally generated images
icons/                App icons (PNG + maskable)
manifest.json         PWA manifest
service-worker.js     Offline caching
```

## Fonts

PhotoNotes suggests Google-font pairings (Lato + Merriweather,
Lora + Source Sans, Montserrat + Cabin, Raleway + Open Sans,
Ubuntu + Kreon). To stay fully local-first, the app **never fetches
fonts from the network**: each pairing uses the font when it is installed
on the device and falls back to carefully chosen system fonts otherwise.
To self-host the exact typefaces, place licensed `woff2` files in a
`fonts/` directory and declare them with `@font-face` in
`styles/main.css`.

## Documentation

- [USER-GUIDE.md](USER-GUIDE.md) — using PhotoNotes step by step
- [TEACHER-GUIDE.md](TEACHER-GUIDE.md) — workshop mode and classroom use
- [PRIVACY.md](PRIVACY.md) — the full privacy explanation
- [INTERVIEW-ETHICS.md](INTERVIEW-ETHICS.md) — recording other people's words with care
- [ACCESSIBILITY.md](ACCESSIBILITY.md) — accessibility features and keyboard use
- [TESTING.md](TESTING.md) — manual test checklist
- [CHANGELOG.md](CHANGELOG.md) — release history
- [PROMPT.md](PROMPT.md) — the original product brief

## Support, bugs and ideas

- 🐞 Bugs / 💡 recommendations / ✉️ feedback: [hello@storitellah.com](mailto:hello@storitellah.com)
  (also available pre-filled from the app footer — your photos and writing
  are never attached automatically)
- ❤️ Support the project: [Patreon](https://patreon.com/kiberastories) ·
  [Ko-fi](https://ko-fi.com/kiberastories) · M-Pesa **+254 711 254 986**

Nothing in PhotoNotes is ever locked behind a donation.

---

Made with love ❤️ by [Storitellah](https://storitellah.com)
