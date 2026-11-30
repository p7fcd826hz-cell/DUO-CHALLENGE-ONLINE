DUO CHALLENGE — REPAIRED BUILD

Upload every file in this folder to the ROOT of your GitHub Pages repository.

Included: index.html, manifest.json, sw.js, icon-192.png, icon-512.png, apple-touch-icon.png.

Repairs in this build:
- Firebase authentication errors are reported clearly and connection attempts time out instead of hanging forever.
- The UI distinguishes successful sign-in from an actual Realtime Database connection.
- Room codes are claimed atomically to avoid overwriting an existing room on a collision.
- Joining a room uses an atomic transaction so simultaneous joins cannot exceed the configured room capacity.
- Room-listener errors are surfaced in the interface.
- Added PWA manifest, iPhone touch icon and a same-origin offline shell service worker.

Important limitations:
- Live Firebase multiplayer was NOT end-to-end tested in this environment because outbound network/DNS access to GitHub Pages and Firebase was unavailable.
- The source HTML does not contain the requested integrated Messenger module; it is not represented as implemented in this build.
- This is a repaired copy of the supplied index(6).html, not a deployment to your GitHub repository.
- Firebase Console must have Anonymous Authentication enabled and Realtime Database rules configured. Do not use unrestricted public write rules.
