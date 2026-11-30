DUO CHALLENGE — UPDATE PACKAGE

Upload ALL files in this folder to the ROOT of the GitHub Pages repository (not just index.html):
index.html, messenger-music.js, manifest.json, sw.js, icon.svg, icon-192.png, icon-512.png, apple-touch-icon.png, firebase-storage.rules.txt.

WHAT CHANGED
- Players can set a display name in Messenger > Friends. It appears in room/private messages and friend requests. The name is saved to the Firebase profile and the current room player record.
- Friend requests now wait for acceptance; accepting creates the friend link on both profiles.
- Personal audio files are saved in IndexedDB on that browser/device, so they remain in the library after closing/reopening the app (subject to browser storage limits and clearing site data).
- A room playlist can be uploaded to Firebase Storage and listed for all room members. Play together / Pause together syncs playback state. Each listener still depends on their browser's audio permission and network.
- Added a short synthesized original DUO sound cue (not a commercial song).
- Added mobile anti-zoom settings and larger touch controls.
- Service worker cache version increased to v3 and now includes messenger-music.js; old shell caches are cleared on activation.

FIREBASE SETUP REQUIRED FOR SHARED PLAYLIST
1. Ensure Firebase Storage is enabled for the existing project.
2. In Firebase Console > Storage > Rules, deploy the contents of firebase-storage.rules.txt.
3. Realtime Database rules must also allow authenticated users to read/write the intended rooms/{roomId}/sharedPlaylist paths, duoProfiles, duoFriendCodes and duoConversations paths. Do not use unrestricted public read/write rules.
4. Test with two separate accounts/devices. Uploading large files can use mobile data; the current per-file limit is 20 MB.

GITHUB PAGES / PC ICON TROUBLESHOOTING
- Upload every file listed above to the repository root, preserving the exact filenames and lowercase spelling.
- Commit and push, then wait for GitHub Pages to finish deploying.
- Open the Pages URL in a private/incognito window first. Hard-refresh with Ctrl+F5 on desktop.
- If the installed PWA still shows the old icon, remove the old home-screen shortcut and install it again; browser/OS icons are cached separately from the page.
- If Messenger/Music is missing, verify that messenger-music.js exists at the same root level as index.html and that the browser console has no 404 or Firebase permission errors.

LIMITATIONS
- Imported personal music is stored locally and is not automatically shared. Use “Upload & share my playlist” to upload copies to Firebase Storage.
- Background playback after leaving/closing the web app is controlled by iOS/browser restrictions and cannot be guaranteed by a website.
- The synthesized DUO cue is an original sound effect, not a full Afro R&B/Soul song catalog.
- Anti-zoom settings reduce accidental zoom; accessibility/browser overrides may still allow zoom on some devices.
