DUO CHALLENGE — LISTEN TOGETHER PATCH

This package is based on the Firebase-enabled DUO CHALLENGE index(6).html source.
It adds a floating Listen Together player and listen-together.js.

HOW IT WORKS
- Audio files are imported and stored locally in each browser using IndexedDB.
- The room playlist stores only track metadata in Firebase Realtime Database.
- Playback state (selected track, play/pause, position, shuffle) is synchronized through Realtime Database.
- Each player must import the same audio file on their own device. The audio itself is NOT uploaded to Firebase.
- Each browser may require the user to tap "Enable audio on this device" before remote playback can start.

GITHUB PAGES
1. Make a backup of the current repository first.
2. Replace the repository's index.html with this index.html.
3. Upload listen-together.js to the SAME repository root, next to index.html.
4. Commit both files, then wait for GitHub Pages deployment.
5. Hard refresh on desktop (Ctrl+F5). On iPhone, close the PWA/site and reopen it.

FIREBASE
The feature uses the existing Firebase Realtime Database configuration and existing anonymous sign-in.
It writes under: rooms/{ROOM_CODE}/listenTogether
No Firebase Storage, no Blaze plan, and no Storage rules are needed.
Your Realtime Database rules must permit authenticated room members to read/write this path.
Do not replace your entire database rules with broad public rules. If your current rules deny writes, inspect them before changing anything.

LIMITATIONS / TEST STATUS
- The code was syntax-checked and package integrity checked.
- It has NOT been tested against your live Firebase project with two real devices.
- The same audio file must exist locally on each device. A missing file is clearly reported.
- Playback synchronization is best-effort; mobile browsers can suspend or block audio until a user gesture.
- The older index(6).html game source is retained to preserve its existing Firebase room implementation. This is a focused feature patch, not a full rebuild of every requested DUO CHALLENGE feature.
