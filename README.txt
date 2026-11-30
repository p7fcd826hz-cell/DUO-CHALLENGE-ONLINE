DUO CHALLENGE — Listen Together + Fixed iPhone Layout

Files:
- index.html: game interface, Firebase room/game code, fixed app header and independently scrolling content area.
- listen-together.js: Listen Together playlist synchronization module.

Mobile layout update:
- App header stays fixed at the top of the viewport.
- iPhone safe-area insets are respected so the title and sound control do not sit underneath the notch/status bar.
- Main game/content area scrolls independently below the header.
- Pinch zoom is disabled in the page viewport; controls use touch-friendly interaction.

Listen Together:
- Each player keeps their own local audio files.
- Firebase Realtime Database synchronizes playlist metadata and playback commands/state.
- No Firebase Storage upload is used. Each player needs the same audio track locally (or an identical built-in track) to hear it.

Deployment:
Upload index.html, listen-together.js, and all other existing project assets together to the repository root. Do not upload only index.html.

Validation:
JavaScript syntax and ZIP integrity should be checked after packaging. The fixed layout must still be tested on a physical iPhone, and Listen Together must be tested with two devices signed in to the same Firebase project. Background playback is not guaranteed by iOS browsers.
