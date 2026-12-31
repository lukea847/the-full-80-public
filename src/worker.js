// The Full 80: serves the game, and passes messages between two phones in the same game.
// It never sees or decides anything about the match. Each phone sends its own full list of picks and calls.
import { DurableObject } from 'cloudflare:workers';

const CODE = /^[A-Z0-9]{6}$/, PEER = /^[a-z0-9]{6,24}$/, MAX_SOCKETS = 6, MAX_BYTES = 8192;

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = url.pathname.match(/^\/ws\/([^/]+)$/);
    if (!m) return env.ASSETS.fetch(req);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const from = req.headers.get('Origin');
    if (!from || URL.parse(from)?.host !== url.host) return new Response('Wrong site', { status: 403 });
    if (!CODE.test(m[1]) || !PEER.test(url.searchParams.get('p') || '')) return new Response('Bad game code', { status: 400 });
    return env.GAMES.get(env.GAMES.idFromName(m[1])).fetch(req);
  }
};

export class Game extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.rate = new Map();
    // pings are answered without waking the game up, which keeps an idle game free
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async fetch(req) {
    const peer = new URL(req.url).searchParams.get('p');
    for (const ws of this.ctx.getWebSockets(peer)) { try { ws.close(4000, 'Replaced'); } catch { } }
    if (this.ctx.getWebSockets().filter(w => !this.ctx.getTags(w).includes(peer)).length >= MAX_SOCKETS) return new Response('Game is full', { status: 503 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server, [peer]);
    this.send({ t: 'who' }, server); // everyone already here says where they are up to
    return new Response(null, { status: 101, webSocket: client });
  }
  send(o, not) { const s = JSON.stringify(o); for (const w of this.ctx.getWebSockets()) if (w !== not) { try { w.send(s); } catch { } } }
  webSocketMessage(ws, msg) {
    const peer = this.ctx.getTags(ws)[0], now = Date.now(), r = this.rate.get(peer) || { n: 40, t: now };
    r.n = Math.min(40, r.n + (now - r.t) / 100); r.t = now; r.n--; this.rate.set(peer, r);
    if (typeof msg !== 'string' || msg.length > MAX_BYTES || r.n < -100) return ws.close(1008, 'Too much');
    if (r.n < 0) return;
    let d; try { d = JSON.parse(msg); } catch { return; }
    if (d && typeof d === 'object') this.send({ t: 'st', peer, d }, ws);
  }
  webSocketClose(ws, code) { this.gone(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch { } }
  webSocketError(ws) { this.gone(ws); }
  gone(ws) { const peer = this.ctx.getTags(ws)[0]; if (!this.ctx.getWebSockets(peer).some(w => w !== ws && w.readyState === 1)) this.send({ t: 'bye', peer }, ws); }
}
