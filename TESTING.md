# PhotoNotes — Testing

PhotoNotes has no build step; testing is a combination of an automated
headless smoke test and this manual checklist. Test in at least: Chrome or
Edge (Windows), Safari (macOS + iOS), Chrome (Android), Firefox.

## Automated smoke test

Serve the repo (`python3 -m http.server 8000`) and open the app in a
headless browser; verify: the page loads with **zero console errors**,
note types / templates / layouts render, typing updates word counts, the
demo project builds, `renderPageToCanvas` returns a canvas, and
`exportPdf` returns an `application/pdf` blob. (The CI-friendly script
used during development drives Chromium over CDP.)

## Manual checklist

### Import
- [ ] Import JPG, PNG, WebP via *Add photo*
- [ ] HEIC on Safari imports (and shows a friendly message elsewhere)
- [ ] TIFF converts where the browser can decode it
- [ ] Multiple image import creates one page per photo
- [ ] Drag and drop anywhere shows the drop hint and imports
- [ ] Paste an image from the clipboard
- [ ] Replace image keeps writing; Remove image asks first
- [ ] EXIF (capture date, camera, lens, ISO, aperture, shutter, focal
      length) appears under Image information for a camera JPG
- [ ] Network tab shows **no** upload of image or text data — ever

### Photo positioning
- [ ] Drag to reposition; wheel zoom; pinch zoom on touch
- [ ] Zoom and rotate sliders; flip H/V
- [ ] Fit, Fill, Centre, Reset behave; aspect ratio is never distorted
- [ ] Crop is non-destructive (Reset returns the full photo)

### Writing
- [ ] Add, edit, reorder, hide, duplicate, lock, delete text blocks
- [ ] All 18 note types selectable; custom type label works
- [ ] Speaker modes (full/first/initials/role/anonymous/custom) render
- [ ] Prompts appear, rotate via “Give me another prompt”, fade once
      writing starts, and can be hidden or disabled
- [ ] Word/character/paragraph counts update live
- [ ] Milestones appear gently and can be switched off; nothing is graded
- [ ] Undo/redo across text, layout and image changes
- [ ] Find & replace across page and project
- [ ] Autosave: reload the page — nothing is lost

### Copy
- [ ] Per-block copy icon copies only that block, preserving paragraphs
- [ ] Copy all text copies the page's writing
- [ ] “Copied ✓” confirmation appears; clipboard contains no metadata

### Design
- [ ] All 26 templates apply without losing writing or photo
- [ ] Apply to every page works
- [ ] All 12 layouts switch correctly, including overlay + floating card
- [ ] Swap image/text sides; page formats change the canvas shape
- [ ] Typography, colour, opacity, rotation, width controls apply
- [ ] Overlay blocks drag with gentle snapping; alignment buttons work

### Multi-photo projects
- [ ] Filmstrip navigation, add page, reorder pages by drag
- [ ] Duplicate and delete pages (delete confirms when content exists)
- [ ] Projects list: open, duplicate, backup, delete, import backup

### Export
- [ ] TXT per block / per page / per project; ZIP per page and per block
- [ ] Filenames follow `Project-Title_Photo-001_Reflection.txt`
- [ ] Markdown, CSV and JSON exports open correctly
- [ ] JPG and PNG exports match the preview; quality slider works
- [ ] Print-size export warns when the photo would upscale
- [ ] Single and multi-page PDF opens in a PDF reader
- [ ] Export credit toggle includes/omits the Storitellah line
- [ ] Project backup exports and re-imports with photographs intact

### PWA / offline
- [ ] Service worker installs; second load works with network disabled
- [ ] Offline banner appears when connectivity drops
- [ ] Install as app on desktop and mobile; icons and theme colour correct
- [ ] Update banner appears when a new version is deployed

### Responsive & touch
- [ ] Desktop, iPad landscape/portrait, iPhone, Android phone and tablet
- [ ] Mobile tabs Photo/Write/Design/Preview/Export all function
- [ ] Keyboard never covers the active writing area on phones
- [ ] Safe areas respected (notches, home indicators)

### Accessibility
- [ ] Full keyboard traversal with visible focus
- [ ] Screen reader announces buttons, tabs, dialogs, text block types
- [ ] High contrast, reduced motion, reduced transparency modes
- [ ] Interface text scaling 85–130%

### Footer & links
- [ ] Footer shows live local date and time, updating without reload
- [ ] Both “Storitellah” links open https://storitellah.com
- [ ] Support modal shows Patreon, Ko-fi and M-Pesa details
- [ ] Bug report / recommendation / feedback open pre-filled emails to
      hello@storitellah.com with app + device info and no user content

### Quality gates
- [ ] Zero console errors during the whole checklist
- [ ] No lost writing in any flow above
- [ ] No distorted photographs anywhere (editor, preview, exports)
