// Live link for head to head. Same shape as a room: presence(), peers(), onPeers(), plus close().
window.NET = {
  code: () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint32Array(6)); return [...r].map(x => A[x % A.length]).join(''); },
  link: c => `${location.origin}/?g=${c}`,
  join(code, onUp) {
    const me = [...crypto.getRandomValues(new Uint8Array(10))].map(x => (x % 36).toString(36)).join(''), map = new Map(), hs = []; let ws, mine = null, last = '', dead = false, wait = 400, heard = 0, tm, soon = 0;
    const tell = () => { for (const h of hs) h({ peers: room.peers() }); }, up = () => ws?.readyState === 1;
    const push = again => { if (!mine || !up()) return; const s = JSON.stringify(mine); if (s === last && !again) return; last = s; ws.send(s); };
    const open = () => {
      if (dead || (ws && ws.readyState < 2)) return; clearTimeout(tm); const w = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${code}?p=${me}`);
      w.onopen = () => { if (w !== ws) return; wait = 400; heard = Date.now(); map.clear(); push(true); onUp?.(true); };
      w.onmessage = e => { if (w !== ws) return; heard = Date.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'who') return push(true); if (m.t === 'st') { map.set(m.peer, { peer: m.peer, sameTab: false, presence: m.d, updatedAt: Date.now() }); tell(); } if (m.t === 'bye' && map.delete(m.peer)) tell(); };
      w.onclose = () => { if (w !== ws || dead) return; onUp?.(false); clearTimeout(tm); tm = setTimeout(open, wait); wait = Math.min(wait * 1.7, 6000); };
    };
    const beat = setInterval(() => { if (!up()) return; if (Date.now() - heard > 32000) { const w = ws; ws = null; try { w.close(); } catch { } if (map.size) { map.clear(); tell(); } return open(); } ws.send('ping'); }, 12000);
    // phones cut the line when you switch apps, so get straight back on it
    const wake = () => { if (document.visibilityState === 'visible') { wait = 400; if (!up()) open(); else ws.send('ping'); } }; document.addEventListener('visibilitychange', wake); addEventListener('online', wake);
    const room = { presence: async p => { mine = { ...mine, ...p }; clearTimeout(soon); soon = setTimeout(push, 40); }, peers: () => [...map.values()], onPeers: h => { hs.push(h); }, up, close() { push(); dead = true; clearInterval(beat); clearTimeout(tm); document.removeEventListener('visibilitychange', wake); removeEventListener('online', wake); const w = ws; setTimeout(() => { try { w?.close(1000); } catch { } }, 150); } };
    open(); return room;
  }
};
