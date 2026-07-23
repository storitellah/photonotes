# PhotoNotes — Product Brief

This document preserves the original product brief that PhotoNotes was
built from. It is the source of truth for the tool's intent.

## Identity

- **Name:** PhotoNotes by Storitellah
- “Storitellah” links to **https://storitellah.com** wherever it appears.
- Support, recommendations and bug reports: **hello@storitellah.com**

## Purpose

A polished, local-first photography reflection and visual journaling tool
for photography students, young photographers, workshop participants,
documentary photographers and visual storytellers. It helps users record
what they **saw, felt, heard, noticed, questioned or remembered** while
making a photograph — not a traditional caption-writing tool.

Users write: personal reflections, thoughts, feelings, opinions, memories,
observations, questions, quotes, interview snippets, conversations, field
notes, context, ideas, what happened before/after, what they wish the
viewer knew, what they would do differently, and what the image means to
them. The result combines photography and reflective writing in a
beautiful, immersive, emotionally engaging format.

## Core experience

Import a photograph → select the kind of note → write beside the
photograph → choose a design template → reposition and style image and
text → preview → export writing separately or merged with the photograph.

Workspace: responsive split screen (image panel + writing panel),
reversible sides, resizable, with 12 layout options (side-by-side,
stacked, overlay, floating card, equal columns, large/small image,
magazine, diary, gallery). Mobile: stacked with Photo / Write / Design /
Preview / Export tabs.

## Requirements summary

- **Import:** JPG/JPEG/PNG/WebP, HEIC/HEIF/TIFF where supported; drag &
  drop, browse, photo library, paste, multiple import, replace, remove.
  All processing local; optional EXIF info (filename, dimensions, ratio,
  size, capture date, camera, lens, ISO, aperture, shutter, focal length).
- **Text layer:** 18 note categories with subtle labels; multiple blocks
  per photo; blocks movable, editable, reorderable, hideable,
  duplicatable, deletable.
- **Prompts:** built-in offline library (thoughts, feelings, observations,
  memory, quotes/interviews, photographer reflection, meaning) with “Give
  me another prompt”; prompts fade once writing starts; no generative AI.
- **Motivation:** gentle encouragement lines and progress milestones
  (first sentence, 50/100 words, saved reflection, quote, observation);
  no grading, ranking or scoring; can be turned off.
- **Writing tools:** distraction-free editor, autosave, counts, undo/redo,
  spellcheck, search/replace, alignment, spacing, fonts, colours,
  bold/italic/underline, quote, highlight, lists, drop cap, column width,
  opacity, rotation; text stays editable until export.
- **Copy:** per-block copy icon with “Copied” confirmation, paragraph
  breaks preserved, no metadata; copy all / plain / formatted.
- **Composition:** image and text as separate editable layers; merged only
  at export (JPG/PNG/PDF). Non-destructive clipping-mask photo frame with
  drag, pinch/wheel zoom, rotate, flips, fit/fill/centre/reset; never
  stretch or distort photographs.
- **Templates:** Blank default + 25 designed templates (Reflection
  Journal, Documentary Notes, Photo Diary, Interview, Quote, Personal
  Essay, Field Notes, Memory, Youth Story, Community Story, Minimal,
  Editorial, Magazine, Exhibition, Scrapbook, Liquid Glass, Black & White,
  Bold Typography, Soft Editorial, Contact Sheet Notes, Polaroid Journal,
  Notebook, Archive Card, Film Strip, Full-Bleed Reflection); switching
  never loses content; customisable; apply to one or many pages.
- **Interface:** refined Liquid Glass finish (translucent panels, blur,
  layered surfaces, rounded corners, subtle depth) with Light, Dark,
  System, reduced transparency, reduced motion and high-contrast modes.
  Toolbar, left sidebar (Photos/Notes/Templates/Layouts/Projects), centre
  workspace, right properties panel; drawers/sheets on mobile.
- **Multi-photo projects:** per-page reflections, templates, layouts;
  filmstrip; reorder, duplicate, delete, add pages; apply one template to
  multiple pages; export complete project.
- **Saving:** IndexedDB, no account, no internet required; rename,
  duplicate, backup export/import, delete, autosave restore. Naming:
  `Project-Title_PhotoNotes_Date_Time`.
- **Text export:** TXT, Markdown, JSON, CSV, per block / per photo / whole
  project / ZIP; names like `Project-Title_Photo-001_Reflection.txt`;
  preserve paragraphs, note type, filename, dates; metadata optional.
- **Combined export:** high-res JPG/PNG, single/multi-page PDF, print
  300 DPI target, adjustable quality, many page formats (A4, A5, square,
  portrait, landscape, 4:5, 1:1, 9:16, 16:9, custom); warn before
  upscaling; optional footer branding.
- **Footer:** live local date · time · “Made with love ❤️ by Storitellah”
  (linked); export credit optional.
- **Support:** Patreon (patreon.com/kiberastories), Ko-fi
  (ko-fi.com/kiberastories), M-Pesa +254711254986 — respectful,
  non-intrusive, nothing feature-gated.
- **Feedback:** Report a Bug / Recommend a Feature / Send Feedback →
  pre-filled email to hello@storitellah.com with app version and device
  info placeholders; never auto-attach user photographs or writing.
- **Privacy:** local-first, no accounts, no uploads, no analytics, no ads,
  no trackers, no social SDKs, no facial recognition, no AI analysis, no
  data selling; deletion controls and storage info provided.
- **Interview ethics:** gentle reminders (accuracy, permission, naming
  risk, sensitive info, anonymity); speaker field with full name / first
  name / initials / role / anonymous / custom; never forced.
- **Workshop mode:** prompts, timed writing, group exercises, printable
  worksheets, facilitator presentation; teachers get no access to private
  student writing unless students export or share it.
- **PWA:** installable, offline-first (manifest, service worker, cached
  assets, local fonts/icons/templates/prompts), offline and update
  indicators, works on Windows, macOS, iPad, iPhone, Android.
- **Touch:** drag, pinch, large targets, swipe, long press, safe areas,
  keyboard-safe writing on phones.
- **Accessibility:** screen-reader labels, keyboard navigation, visible
  focus, high contrast, reduced motion/transparency, adjustable text
  sizes, colour-blind-friendly controls, plain language; never colour-only
  status.
- **Design system:** reflective, calm, creative, immersive, editorial,
  warm, modern; Google-font pairings (Lato+Merriweather, Lora+Source Sans,
  Montserrat+Cabin, Raleway+Open Sans, Ubuntu+Kreon); must not look like
  an AI chatbot.
- **Demo content:** sample projects covering reflection, interview, quote,
  observation, memory, field note, multiple blocks and key layouts, using
  placeholder or openly licensed images only.

## Final result

PhotoNotes should feel less like completing a form and more like opening a
calm creative space that encourages the user to look again, remember more,
and write what the photograph alone cannot say.
