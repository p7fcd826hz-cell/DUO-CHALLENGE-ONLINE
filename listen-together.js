/* DUO CHALLENGE — Listen Together (no Firebase Storage)
   Playlist metadata + playback commands sync through Realtime Database.
   Audio files remain in each player's own browser/device (IndexedDB).
*/
(() => {
  'use strict';
  const DB_NAME = 'duo-listen-together-v1';
  const STORE = 'audioFiles';
  const $ = (id) => document.getElementById(id);
  let dbLocal, audio, objectUrl = null, roomUnsub = null, stateUnsub = null;
  let roomCode = null, uid = null, sharedState = null, sharedItems = {};
  let localTracks = [], currentTrackId = null, applyingRemote = false;
  let hasUnlockedAudio = false, lastRemoteStamp = 0, syncTimer = null;

  function openLocalDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
      req.onsuccess = () => { dbLocal = req.result; resolve(dbLocal); };
      req.onerror = () => reject(req.error);
    });
  }
  function localRequest(mode, fn) {
    return new Promise((resolve, reject) => {
      const tx = dbLocal.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      const req = fn(store);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  const allLocal = () => localRequest('readonly', s => s.getAll());
  const putLocal = (item) => localRequest('readwrite', s => s.put(item));
  const deleteLocal = (id) => localRequest('readwrite', s => s.delete(id));
  const makeId = f => `${f.name}::${f.size}::${f.lastModified || 0}`;
  const dbKey = value => { const bytes = new TextEncoder().encode(String(value)); let binary=''; bytes.forEach(b=>binary+=String.fromCharCode(b)); return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); };
  const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function currentApi() { return window.firebaseDuo || null; }
  function currentRoomCode() { return window.getCurrentRoomCode?.() || null; }
  function currentUser() { return window.getCurrentUser?.() || null; }
  function roomPath(code, suffix) { return `rooms/${code}/listenTogether/${suffix}`; }
  function status(message, bad=false) {
    const el = $('ltStatus'); if (!el) return;
    el.textContent = message; el.style.color = bad ? '#ff8b8b' : '#a9c5e8';
  }

  function mount() {
    if (document.getElementById('listenTogetherRoot')) return;
    const css = document.createElement('style');
    css.textContent = `
      #ltFab{position:fixed;right:18px;bottom:20px;z-index:9900;border:0;border-radius:999px;background:#1c74df;color:#fff;padding:14px 18px;font-weight:800;box-shadow:0 10px 28px #0007;cursor:pointer}
      #listenTogetherRoot{position:fixed;inset:0;z-index:9899;display:none;background:#061326ed;backdrop-filter:blur(8px);padding:16px;overflow:auto;color:#edf4ff;font-family:inherit}
      #listenTogetherRoot.open{display:flex;align-items:center;justify-content:center}
      #ltPanel{width:min(680px,100%);max-height:92dvh;overflow:auto;background:#0d1e35;border:1px solid #284361;border-radius:22px;padding:20px;box-shadow:0 22px 70px #0009}
      #ltPanel button{border:1px solid #315274;background:#173454;color:#f5f8ff;border-radius:11px;padding:10px 13px;font-weight:700;cursor:pointer}
      #ltPanel button.primary{background:#1674db;border-color:#1674db}
      #ltPanel button:disabled{opacity:.45;cursor:not-allowed}
      #ltPanel input[type=file]{max-width:100%;color:#c7d7e9}
      #ltPanel .lt-row{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
      #ltPanel .lt-muted{color:#9fb4cc;font-size:13px}
      #ltPanel .lt-track{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid #263f5c;border-radius:12px;margin:7px 0;background:#102640}
      #ltPanel .lt-track .lt-track-name{flex:1;min-width:0;overflow-wrap:anywhere}
      #ltPanel .lt-track small{display:block;color:#9fb4cc}
      #ltPanel .lt-active{border-color:#38a2ff;background:#12365a}
      #ltPanel .lt-cover{width:38px;height:38px;border-radius:9px;background:linear-gradient(135deg,#176ac8,#8b5cf6);display:grid;place-items:center;font-size:18px;flex-shrink:0}
      #ltProgress{width:100%;accent-color:#4ca6ff}
      #ltVolume{width:120px;accent-color:#4ca6ff}
      @media(max-width:520px){#ltPanel{padding:15px}#ltFab{right:12px;bottom:12px;padding:12px 14px}}
    `;
    document.head.appendChild(css);
    const fab = document.createElement('button'); fab.id='ltFab'; fab.type='button'; fab.textContent='♫ Listen Together';
    fab.addEventListener('click', openPanel);
    const root = document.createElement('div'); root.id='listenTogetherRoot';
    root.innerHTML = `<section id="ltPanel" role="dialog" aria-modal="true" aria-label="Listen Together">
      <div class="lt-row" style="justify-content:space-between"><div><div style="font-size:20px;font-weight:900">♫ Listen Together</div><div class="lt-muted">Share the playlist and playback controls — not audio files.</div></div><button id="ltClose" aria-label="Close">✕</button></div>
      <div style="margin:15px 0;padding:12px;border:1px solid #284361;border-radius:13px;background:#0a192c">
        <div class="lt-row" style="justify-content:space-between"><strong id="ltNowTitle">No track selected</strong><span class="lt-muted" id="ltRoomLabel">Not in a room</span></div>
        <div class="lt-muted" id="ltNowMeta" style="margin:5px 0 12px">Join a DUO room to share a playlist.</div>
        <audio id="ltAudio" preload="metadata" style="display:none"></audio>
        <input id="ltProgress" type="range" min="0" max="1000" value="0" aria-label="Track position">
        <div class="lt-row" style="justify-content:space-between"><span class="lt-muted" id="ltElapsed">0:00</span><span class="lt-muted" id="ltDuration">0:00</span></div>
        <div class="lt-row" style="justify-content:center;margin-top:10px"><button id="ltPrev">⏮</button><button id="ltPlay" class="primary">▶ Play together</button><button id="ltNext">⏭</button><button id="ltShuffle">⇄ Shuffle: Off</button></div>
        <div class="lt-row" style="justify-content:space-between;margin-top:10px"><span class="lt-muted">Your volume</span><input id="ltVolume" type="range" min="0" max="1" step="0.01" value="0.8"><span class="lt-muted">Local volume</span></div>
        <div class="lt-row" style="margin-top:10px"><button id="ltUnlock">Enable audio on this device</button><span class="lt-muted">Tap once if your browser blocks remote playback.</span></div>
      </div>
      <div style="display:grid;gap:9px;margin:15px 0"><strong>Your personal library</strong><input id="ltFiles" type="file" accept="audio/*" multiple><div class="lt-muted">Imported files stay on this device. The other player must import the same track separately.</div><div class="lt-row"><button id="ltAddSelected" class="primary">Add selected tracks to room playlist</button><button id="ltClearLocal">Clear my local library</button></div></div>
      <div style="margin-top:15px"><div class="lt-row" style="justify-content:space-between"><strong>Room playlist</strong><span class="lt-muted" id="ltCount">0 tracks</span></div><div id="ltPlaylist" class="lt-muted" style="margin-top:8px">Join a room to load the shared playlist.</div></div>
      <div id="ltStatus" class="lt-muted" role="status" style="margin-top:13px">Ready.</div>
    </section>`;
    root.addEventListener('click', e => { if (e.target === root) closePanel(); });
    document.body.append(fab, root);
    audio = $('ltAudio');
    $('ltClose').onclick = closePanel;
    $('ltFiles').addEventListener('change', importFiles);
    $('ltAddSelected').onclick = addLocalTracksToRoom;
    $('ltClearLocal').onclick = clearLocalLibrary;
    $('ltPlay').onclick = toggleSharedPlayback;
    $('ltPrev').onclick = () => stepTrack(-1);
    $('ltNext').onclick = () => stepTrack(1);
    $('ltShuffle').onclick = toggleShuffle;
    $('ltUnlock').onclick = unlockAudio;
    $('ltVolume').oninput = e => { audio.volume = Number(e.target.value); };
    $('ltProgress').addEventListener('change', e => { if (!audio.src) return; audio.currentTime = Number(e.target.value)/1000 * (audio.duration || 0); publishPlayback('seek'); });
    audio.addEventListener('loadedmetadata', updateProgress);
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('ended', () => stepTrack(1));
    audio.volume = 0.8;
    loadLocalLibrary();
    setInterval(() => { updateProgress(); correctDrift(); }, 1000);
    window.addEventListener('duo-room-changed', connectRoom);
    window.addEventListener('duo-room-left', disconnectRoom);
    // Poll current room because the existing game doesn't dispatch room lifecycle events.
    setInterval(() => { const code = currentRoomCode(); if (code !== roomCode) connectRoom(); }, 1200);
  }
  function openPanel(){ $('listenTogetherRoot').classList.add('open'); connectRoom(); }
  function closePanel(){ $('listenTogetherRoot').classList.remove('open'); }
  function formatTime(s){ if (!Number.isFinite(s)) return '0:00'; const n=Math.max(0,Math.floor(s)); return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`; }

  async function loadLocalLibrary(){
    try { await openLocalDB(); localTracks = await allLocal(); renderLocal(); }
    catch(e){ console.error(e); status('Local audio storage is unavailable in this browser.', true); }
  }
  async function importFiles(e){
    const files = [...(e.target.files || [])]; if (!files.length) return;
    for (const file of files) {
      if (!file.type.startsWith('audio/')) continue;
      const id = makeId(file);
      await putLocal({id, name:file.name, size:file.size, lastModified:file.lastModified || 0, type:file.type, blob:file});
    }
    $('ltFiles').value=''; localTracks=await allLocal(); renderLocal(); status(`${files.length} file(s) saved on this device.`);
  }
  async function clearLocalLibrary(){
    if (!confirm('Remove all imported audio from this device? This does not change the room playlist.')) return;
    for (const t of localTracks) await deleteLocal(t.id);
    localTracks=[]; renderLocal(); if (objectUrl) URL.revokeObjectURL(objectUrl); objectUrl=null; audio.pause(); audio.removeAttribute('src'); currentTrackId=null; status('Your local library was cleared.');
  }
  function renderLocal(){
    const list=$('ltPlaylist');
    const roomItems=Object.values(sharedItems || {});
    $('ltCount').textContent=`${roomItems.length} track${roomItems.length===1?'':'s'}`;
    if (!roomCode) { list.textContent='Join a room to load the shared playlist.'; return; }
    if (!roomItems.length) { list.innerHTML='<div class="lt-muted">The room playlist is empty. Import audio, then add tracks above.</div>'; return; }
    list.innerHTML='';
    roomItems.sort((a,b)=>(a.addedAt||0)-(b.addedAt||0)).forEach(item=>{
      const local=localTracks.find(t=>t.id===item.id);
      const row=document.createElement('div'); row.className='lt-track'+(sharedState?.trackId===item.id?' lt-active':'');
      row.innerHTML=`<div class="lt-cover">♫</div><div class="lt-track-name"><strong>${escapeHtml(item.name)}</strong><small>${local?'Available on this device':'Not on this device — import the same file'}</small></div><button ${local?'':'disabled'} data-play="${escapeHtml(item.id)}">Play</button>`;
      row.querySelector('[data-play]')?.addEventListener('click',()=>selectTrack(item.id,true)); list.appendChild(row);
    });
  }
  async function addLocalTracksToRoom(){
    const api=currentApi(), code=currentRoomCode(), user=currentUser();
    if (!api || !code || !user) { status('Join a room before sharing a playlist.', true); return; }
    if (!localTracks.length) { status('Import at least one audio file first.', true); return; }
    try {
      const updates={}; localTracks.forEach(t=>{ updates[roomPath(code,`playlist/${dbKey(t.id)}`)]={id:t.id,name:t.name,size:t.size,type:t.type||'audio',addedBy:user.uid,addedAt:Date.now()}; });
      await api.update(api.ref(api.db), updates);
      status('Playlist updated. Other players can see the track list. They need the same audio files locally.');
    } catch(e){ console.error(e); status('Could not update the room playlist. Check Realtime Database rules.', true); }
  }
  function connectRoom(){
    const code=currentRoomCode(), api=currentApi(), user=currentUser();
    if (!code || !api || !user) { disconnectRoom(); $('ltRoomLabel').textContent='Not in a room'; renderLocal(); return; }
    if (code===roomCode && uid===user.uid) return;
    disconnectRoom(); roomCode=code; uid=user.uid;
    $('ltRoomLabel').textContent=`Room ${code}`;
    stateUnsub=api.onValue(api.ref(api.db,`rooms/${code}/listenTogether`), snap=>{
      const data=snap.val() || {}; sharedItems=data.playlist || {}; sharedState=data.state || null;
      renderLocal(); applyRemoteState();
    }, err=>status('Room music sync unavailable. Check database rules.', true));
    status('Connected to room playlist.');
  }
  function disconnectRoom(){
    if (typeof stateUnsub==='function') stateUnsub(); stateUnsub=null;
    if (typeof roomUnsub==='function') roomUnsub(); roomUnsub=null;
    roomCode=null; uid=null; sharedItems={}; sharedState=null; lastRemoteStamp=0;
    if ($('ltRoomLabel')) $('ltRoomLabel').textContent='Not in a room';
  }
  function findLocal(id){ return localTracks.find(t=>t.id===id); }
  async function loadTrack(id){
    const track=findLocal(id); if (!track) { status('This track is not stored on this device. Import the exact same file to listen.', true); return false; }
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl=URL.createObjectURL(track.blob); audio.src=objectUrl; currentTrackId=id;
    $('ltNowTitle').textContent=track.name; $('ltNowMeta').textContent='Available locally · shared room controls';
    await new Promise(resolve=>{ if (audio.readyState>=1) return resolve(); audio.addEventListener('loadedmetadata',resolve,{once:true}); audio.addEventListener('error',resolve,{once:true}); });
    return true;
  }
  async function selectTrack(id, play){
    const api=currentApi(); if (!roomCode || !api) { status('Join a room first.', true); return; }
    const ok=await loadTrack(id); if (!ok) return;
    await writeState({trackId:id, playing:!!play, position:0, updatedAt:Date.now(), changedBy:uid});
    if (play) { try { await audio.play(); hasUnlockedAudio=true; } catch { status('Tap Enable audio on this device to allow playback.', true); } }
  }
  async function writeState(next){
    const api=currentApi(); if (!api || !roomCode) return;
    try { await api.set(api.ref(api.db,roomPath(roomCode,'state')), next); }
    catch(e){ console.error(e); status('Playback command could not sync. Check database rules.', true); }
  }
  async function publishPlayback(reason){
    if (applyingRemote || !roomCode || !currentTrackId) return;
    await writeState({trackId:currentTrackId,playing:!audio.paused,position:audio.currentTime||0,updatedAt:Date.now(),changedBy:uid,reason});
  }
  async function toggleSharedPlayback(){
    if (!roomCode) { status('Join a room first.', true); return; }
    if (!currentTrackId) {
      const first=Object.values(sharedItems)[0]; if (!first) { status('Add tracks to the room playlist first.', true); return; }
      await selectTrack(first.id,true); return;
    }
    if (audio.paused) {
      try { await audio.play(); hasUnlockedAudio=true; await publishPlayback('play'); }
      catch { status('Tap Enable audio on this device, then press Play together.', true); }
    } else { audio.pause(); await publishPlayback('pause'); }
  }
  async function unlockAudio(){
    hasUnlockedAudio=true;
    if (sharedState?.trackId) {
      const ok=await loadTrack(sharedState.trackId);
      if (ok) { audio.currentTime=targetPosition(sharedState); if (sharedState.playing) { try { await audio.play(); status('Audio enabled and synchronized.'); } catch { status('Your browser still blocks playback. Press Play on this device.', true); } } else status('Audio enabled.'); }
    } else { status('Audio enabled on this device.'); }
  }
  async function stepTrack(delta){
    const list=Object.values(sharedItems).sort((a,b)=>(a.addedAt||0)-(b.addedAt||0)); if (!list.length) return;
    let index=list.findIndex(x=>x.id===currentTrackId);
    if (sharedState?.shuffle && delta>0 && list.length>1) { let next=index; while(next===index) next=Math.floor(Math.random()*list.length); index=next; }
    else index=(index+delta+list.length)%list.length;
    await selectTrack(list[index].id,true);
  }
  async function toggleShuffle(){
    if (!roomCode || !currentApi()) { status('Join a room first.',true); return; }
    const next=!sharedState?.shuffle; const api=currentApi();
    try { await api.update(api.ref(api.db,roomPath(roomCode,'state')), {shuffle:next,updatedAt:Date.now(),changedBy:uid}); $('ltShuffle').textContent=`⇄ Shuffle: ${next?'On':'Off'}`; }
    catch(e){ status('Could not update shuffle setting.',true); }
  }
  function targetPosition(state){ return Math.max(0,(Number(state.position)||0)+(state.playing?(Date.now()-(Number(state.updatedAt)||Date.now()))/1000:0)); }
  async function applyRemoteState(){
    const s=sharedState; if (!s || !s.trackId) { $('ltNowTitle').textContent='No track selected'; $('ltNowMeta').textContent='Choose a track from the room playlist.'; return; }
    $('ltShuffle').textContent=`⇄ Shuffle: ${s.shuffle?'On':'Off'}`;
    if (s.changedBy===uid && s.updatedAt===lastRemoteStamp) return;
    if (s.trackId!==currentTrackId) { const ok=await loadTrack(s.trackId); if (!ok) return; }
    const stamp=Number(s.updatedAt)||0; if (stamp && stamp===lastRemoteStamp) return; lastRemoteStamp=stamp;
    const target=targetPosition(s);
    applyingRemote=true;
    if (Number.isFinite(audio.duration) && Math.abs(audio.currentTime-target)>1.8) audio.currentTime=Math.min(target,Math.max(0,audio.duration-0.2));
    if (s.playing) {
      if (hasUnlockedAudio) { try { await audio.play(); } catch { status('Tap Enable audio on this device to hear the shared track.',true); } }
      else status('Shared track selected. Tap Enable audio on this device to listen.');
    } else audio.pause();
    applyingRemote=false;
    $('ltPlay').textContent=audio.paused?'▶ Play together':'Ⅱ Pause together';
  }
  function correctDrift(){
    if (!sharedState?.playing || !currentTrackId || sharedState.trackId!==currentTrackId || audio.paused || applyingRemote || !Number.isFinite(audio.duration)) return;
    const target=targetPosition(sharedState);
    if (Math.abs(audio.currentTime-target)>2.2) { applyingRemote=true; audio.currentTime=Math.min(target,Math.max(0,audio.duration-0.2)); applyingRemote=false; }
  }
  function updateProgress(){
    if (!audio || !$('ltProgress')) return;
    const duration=audio.duration||0, current=audio.currentTime||0;
    $('ltProgress').value=duration?Math.round(current/duration*1000):0;
    $('ltElapsed').textContent=formatTime(current); $('ltDuration').textContent=formatTime(duration);
    $('ltPlay').textContent=audio.paused?'▶ Play together':'Ⅱ Pause together';
  }
  window.addEventListener('beforeunload',()=>{ if (objectUrl) URL.revokeObjectURL(objectUrl); });
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount); else mount();
})();
