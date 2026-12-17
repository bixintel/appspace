# HandWrite Studio 1.3

HandWrite Studio is a local-first handwriting-style document editor built with plain HTML, CSS and JavaScript. Version 1.3 improves pagination control, print sizing, templates, named project copies and manual backup/recovery.

## Run it

1. Extract the ZIP.
2. Open `index.html` in a modern browser, or use a local server for better file-import compatibility:
   - Run `python -m http.server 8000` from the project folder.
   - Visit `http://localhost:8000`.
3. Internet access is required for Google Fonts and the third-party libraries used for DOCX/PDF import and DOCX export.

No build tools or package manager are required.

## Version 1.3 features

- Paginated preview, thumbnails, zoom, previous/next page navigation.
- Manual page breaks using **Insert page break**. The marker is represented in the editor as `[[PAGE BREAK]]` and does not render as visible body text.
- Improved PDF print layout using physical page dimensions and CSS `@page` sizing.
- Native editable DOCX export with page-break markers translated into Word page breaks.
- PNG page images (one PNG per page).
- Templates: personal letter, journal, study notes, manuscript page and blank document.
- Browser autosave/recovery for the current draft.
- Named saved project copies with open/delete controls.
- Downloadable JSON backup and restore from backup.
- A storage adapter contract and cloud adapter placeholder for future accounts/sync.
- A4, US Letter and A5; portrait/landscape; lined/plain/notebook paper; headers and footers; handwriting fonts and subtle variation.
- Import `.txt`, `.md`, `.csv`, `.docx`, and text-based `.pdf`.

## Setup and storage

Draft recovery and saved project copies are stored in browser `localStorage` on the current device. They do not sync across browsers or devices. Use **Download backup JSON** for a portable copy and **Restore backup** to restore it. Browser storage can be cleared by the user, and storage limits vary by browser.

The project exposes `window.HandWriteStudio.storage` as the local storage interface and `window.HandWriteStudio.CloudStorageAdapter` as a placeholder contract. Cloud accounts, authentication, a remote database, and sync are not implemented. The placeholder does not send data to a server and is not a secure cloud service.

## Export notes and known limitations

- **PDF:** Export opens a dedicated print window. Select “Save as PDF” in the browser print dialog. Print margins, font loading and browser print engines can still introduce differences from the preview.
- **DOCX:** Produces a genuine editable Word document. Paragraphs, basic font settings, page size/margins, headers/footers and manual page breaks are represented. Fonts are not embedded; Word may substitute fonts. The Word layout engine can reflow text differently from the app.
- **PNG:** Produces separate raster images per page. Very long documents trigger multiple downloads and some browsers require permission. Browser font rendering can differ.
- **Pagination:** Preview pagination is an approximation based on browser canvas text measurement. It is improved but not guaranteed to match Word or all print engines pixel-for-pixel.
- **Import:** PDF import extracts selectable text only; scanned PDF OCR is not included. Imported reading order and paragraph breaks may need correction.
- **Fonts:** Handwriting fonts are loaded from Google Fonts; offline fallback fonts may appear.
- **Handwriting variation:** Variation is decorative, not a replica of any real person's handwriting.
- **Privacy:** Avoid saving sensitive material on shared devices.

## Main files

- `index.html` — user interface and external library references.
- `styles.css` — responsive UI, page preview and project controls.
- `app.js` — editor state, pagination, local project library, import and export.
- `README.md` — setup, export details and limitations.
- `CHANGELOG.md` — release notes.

## Suggested next stage

Version 1.4 can add richer text formatting, custom page-break visualization, a project library with search and duplicate/rename workflows, more robust export QA, bundled offline fonts, and optional OCR. Cloud sync should only be introduced with a real authenticated backend, access rules and conflict handling.
