# PhotoNotes — Privacy

PhotoNotes may hold private photographs, interviews, quotes and personal
reflections. It is therefore built **local-first and private by design**.

## The short version

Everything you make in PhotoNotes stays on your device. PhotoNotes has no
server, no account system, and no way to see your work.

## What PhotoNotes does

- **Stores locally.** Projects, writing and photographs are saved in your
  browser's IndexedDB storage on this device only.
- **Processes locally.** Image decoding, EXIF reading, template rendering
  and every export happen entirely in your browser.
- **Works offline.** After the first visit (or installation as an app),
  the application runs without internet access.

## What PhotoNotes never does

- ❌ No accounts and no sign-in
- ❌ No photo uploads and no text uploads — there is no server to upload to
- ❌ No analytics or telemetry
- ❌ No advertising
- ❌ No trackers and no third-party behavioural profiling
- ❌ No social-media SDKs
- ❌ No facial recognition
- ❌ No automatic AI analysis of images or writing
- ❌ No data selling — there is no data to sell

The only network activity is your browser fetching the app's own files
(HTML, CSS, JavaScript, icons) from wherever PhotoNotes is hosted, and
only until the service worker has cached them for offline use.

## Bug reports and feedback

The *Report a Bug*, *Recommend a Feature* and *Send Feedback* buttons open
a pre-filled email to hello@storitellah.com containing only the app
version and basic device/browser information. **Your photographs, writing
and project data are never attached automatically.** If you want to share
a file, you must attach it yourself, deliberately.

## Your controls

Inside the app you can:

- Delete a selected photograph
- Delete a selected note
- Delete a whole project
- **Delete all local data** (Settings)
- Export a full project backup before any deletion
- See how much local storage PhotoNotes is using (Settings)

## Things to know

- **Clearing browser data deletes your projects.** Browsers treat
  IndexedDB as site data. Export project backups for anything you cannot
  afford to lose.
- **Shared devices:** anyone using the same browser profile can open your
  projects. On shared machines, export a backup and use *Delete all local
  data* when you finish.
- **Backups are unencrypted files.** A `.photonotes.json` backup contains
  your photographs and writing; store it as carefully as you would the
  photographs themselves.
- **Exports are yours.** Once you export an image, PDF or text file, it is
  an ordinary file under your control; sharing it is always your decision.

## Questions

[hello@storitellah.com](mailto:hello@storitellah.com) ·
[storitellah.com](https://storitellah.com)
