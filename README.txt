PROJECT CLOVER V3 — EXPERIMENTAL LOCAL AI TEST

This is a separate V3 prototype. It does not modify Project Clover V2.

INSTALL
1. Upload the six files directly into the ROOT of the project-clover-v3 GitHub repository.
2. Enable GitHub Pages: Settings > Pages > Deploy from a branch > main > /(root).
3. Open the Pages URL in Safari.
4. Keep the device online for the first setup. The app loads the WebLLM package from esm.run and lists small instruction/chat models from the package catalogue.
5. Select the smallest listed model and load it on Wi-Fi. Model files may be large; keep Safari open and monitor device temperature and storage.
6. Send a short test prompt.

IMPORTANT LIMITATIONS
- This is an experimental WebLLM integration, not a finished roleplay app.
- Actual model availability, performance, memory use, and caching on iPadOS Safari must be tested.
- A successful WebGPU diagnostic does not guarantee a model will load.
- The model package is fetched from esm.run and model assets are fetched from their configured hosts. First-time setup requires internet.
- The service worker caches only the app shell. It does NOT guarantee that WebLLM's package or model weights are cached for offline use.
- Browser localStorage stores this test conversation. Export it before clearing browser data.
- Do not clear Safari website data during testing.
- V2 remains separate and unchanged.
