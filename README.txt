PROJECT CLOVER V3 — REPAIR BUILD

Files in this folder:
- index.html
- styles.css
- app.js
- manifest.webmanifest
- sw.js
- README.txt

IMPORTANT:
1. This is an experimental repair build, not a finished roleplay application.
2. The app uses WebLLM in the browser. The WebLLM package and model weights are downloaded from their hosting sources during setup.
3. This repair does not delete IndexedDB databases or unrelated Cache Storage entries.
4. The service worker uses a new shell cache name and network-first updates for app files. It only removes older caches whose names begin with project-clover-v3-shell-.
5. The downloaded model is not guaranteed to persist or work offline in iPad Safari.
6. Keep your existing V2 repository unchanged.
7. Before replacing files, export any important test conversation.

To install, upload all six files to the ROOT of the existing project-clover-v3 GitHub repository, replacing files with the same names.
