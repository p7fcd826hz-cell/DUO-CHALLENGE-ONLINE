DUO CHALLENGE — COMPLETE REBUILD PACKAGE

Included: original DUO game screens and mini-games, Firebase room system (up to 8 seats as configured in the original UI), integrated Messenger panel (room chat, friend codes, friend add/request, private chat), local personal music player/import, new icon, PWA manifest and service worker.

IMPORTANT: Messenger uses Firebase Realtime Database paths duoProfiles, duoFriendCodes, duoConversations and rooms/{code}/chat/messages. Firebase Authentication must allow Anonymous sign-in. Database rules must permit authenticated users only the intended paths; do not use unrestricted public read/write rules. The chat module cannot be confirmed live until the database rules are deployed and tested with two accounts.

Music: personal files are loaded locally using browser object URLs and are not uploaded. No commercial/royalty-free song catalog is bundled; use music you own or are licensed to use. iOS background playback/autoplay is browser-controlled and not guaranteed.

Publish: upload every file in this folder to the ROOT of the existing GitHub Pages repository, replacing old files only after backing up the current repository. Keep all files at the same root level. Then open the Pages URL, refresh/update the installed PWA.
