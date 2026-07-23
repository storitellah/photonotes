# PhotoNotes — Accessibility

PhotoNotes aims to be usable by everyone, on any device, with any input
method. This document describes what is provided and how to use it.

## Display and comfort settings

Open **Settings** (gear icon in the toolbar):

- **Theme** — Liquid Glass Light, Liquid Glass Dark, or follow the system.
- **Reduced transparency** — replaces glass blur with solid panels.
- **Reduced motion** — disables transitions and animations (the system
  `prefers-reduced-motion` setting is also respected automatically).
- **High contrast** — solid surfaces, strong borders, maximum-contrast
  text in both light and dark themes.
- **Interface text size** — scales the whole interface from 85% to 130%.
- Writing text size is independent, per text block (Typography panel).

## Keyboard

- Every control is reachable with **Tab / Shift+Tab**; focus is always
  visible as a high-contrast ring.
- A **Skip to workspace** link is the first focusable element.
- Dialogs close with **Esc** and return focus to where you were.
- Shortcuts: Ctrl/Cmd+S save, Ctrl/Cmd+Z undo, Shift+Ctrl/Cmd+Z redo,
  Ctrl/Cmd+Alt+N new project, Ctrl/Cmd+V paste photo.

## Screen readers

- All buttons and icon-only controls carry `aria-label`s.
- Sidebar sections are labelled tabs (`role="tablist"` / `tab` /
  `tabpanel`); dialogs use `role="dialog"` with `aria-modal`.
- Text blocks are labelled multiline textboxes announcing their note type.
- Save status, toasts, word counts and the workshop timer are polite live
  regions.
- Status is never communicated by colour alone — saved/saving is text,
  milestones show a ✓, errors are worded messages.

## Touch

- Touch targets aim for a minimum of ~32–44px.
- All gestures have button equivalents: pinch-zoom ↔ zoom slider,
  drag-position ↔ Fit/Fill/Centre buttons, swipe ↔ filmstrip buttons.
- iOS safe areas and Android navigation areas are respected
  (`viewport-fit=cover` + `env(safe-area-inset-*)`).
- The active writing area stays visible above the on-screen keyboard.

## Language

Interface copy uses plain language, avoids jargon, and error messages say
what happened and what to try next.

## Known limitations

- Dragging text blocks in overlay layouts is pointer-based; the alignment
  buttons (left/centre/right/top/middle/bottom) provide the keyboard
  alternative.
- Spellcheck quality depends on the browser's dictionary.

Found an accessibility barrier? Please tell us:
[hello@storitellah.com](mailto:hello@storitellah.com) — accessibility
reports are treated as bugs, not feature requests.
