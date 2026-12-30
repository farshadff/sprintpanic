export const lanStep = 1 / 30;
const byId = id => document.getElementById(id);

// A device this far behind (a late joiner or a tab that was hidden) skips ahead without drawing.
const skipAfter = 5 / lanStep;
const build = document.querySelector('meta[name=sprint-build]')?.content;

export const lanEnabled = document.querySelector('meta[name=sprint-mode]')?.content === 'lan';

export function seededRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let value = Math.imul(seed ^ seed >>> 15, seed | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

export function createLanRoom(roles, { reset, simulate, showing, wakeAudio, onOpen, onClose }) {
  const panel = byId('room');
  const toggle = byId('room-toggle');
  const status = byId('room-status');
  const start = byId('room-start');
  const resetButton = byId('reset');
  const watch = byId('room-watch');
  const close = byId('room-close');
  let token;
  let stream;
  let connecting = false;
  let connected = false;
  let state;
  let currentRound;
  let seed;
  let simulated = -1;
  let skipping = false;
  let playback = 0;
  let lastAdvance = 0;
  let eventCount = 0;
  let events = [];
  let eventIndex = 0;
  let rosterKey;
  let movePending = false;
  let forceStop = false;
  let lastMove = '';
  let lastMoveAt = 0;
  let changingShift = false;
  const shiftExists = () => state?.seed != null;

  function show(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) onOpen();
    else onClose();
  }

  toggle.hidden = false;
  toggle.addEventListener('click', () => show(!shiftExists() || panel.hidden));
  byId('splash').hidden = true;
  byId('start').hidden = true;
  resetButton.hidden = true;
  resetButton.setAttribute('aria-label', 'End shift');
  resetButton.title = 'End the shift and return everyone to the lobby';
  resetButton.querySelector('path').setAttribute('d', 'M6 6h12v12H6z');
  byId('reset-label').hidden = false;
  show(true);
  const buttons = roles.map(({ name, role }, slot) => {
    const button = document.createElement('button');
    const title = document.createElement('strong');
    const info = document.createElement('small');
    title.textContent = name;
    info.textContent = role;
    button.setAttribute('aria-pressed', 'false');
    button.disabled = true;
    button.append(title, info);
    button.addEventListener('click', async () => {
      wakeAudio();
      if (await command('pick', { slot })) {
        status.textContent = `Claimed ${name}.`;
        if (shiftExists()) show(false);
      }
    });
    byId('room-roster').append(button);
    return button;
  });

  function drawRoom() {
    if (!state) return;
    const { host, slots, you, round } = state;
    const active = shiftExists();
    const key = JSON.stringify([connected, host, slots, you, round, active]);
    if (rosterKey === key) return;
    rosterKey = key;
    const name = you === null ? null : roles[you].name;
    const list = byId('room-abilities');
    list.hidden = !name;
    list.replaceChildren(...(name ? roles[you].abilities : []).map((ability, index) => {
      const item = document.createElement('li');
      const number = document.createElement('kbd');
      number.textContent = index + 1;
      item.append(number, ability);
      return item;
    }));
    toggle.textContent = name ?? 'Room';
    toggle.setAttribute('aria-label', name ? `Room · playing as ${name}` : 'Wi-Fi room');
    byId('room-address').hidden = !host;
    status.textContent = !connected ? 'Reconnecting to the room…' :
      name ? `You’re playing as ${name}.` :
      'Choose a character. AI plays every open slot.';
    buttons.forEach((button, slot) => {
      const isMine = you === slot;
      const availability = isMine ? 'You' : slots[slot] ? 'Taken' : 'AI';
      button.disabled = !connected || slots[slot] && !isMine;
      button.setAttribute('aria-pressed', String(isMine));
      button.lastElementChild.textContent = `${roles[slot].role} · ${availability}`;
    });
    watch.disabled = !connected || you === null;
    close.hidden = !active;
    start.hidden = !host;
    start.textContent = active ? 'End shift' : 'Start shift';
    start.disabled = !connected || changingShift;
    resetButton.hidden = !host || !active;
    resetButton.disabled = !connected || changingShift;
    byId('start').hidden = !host;
  }

  async function post(path, data) {
    const response = await fetch(path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      signal: AbortSignal.timeout?.(3500),
    });
    return { response, data: await response.json() };
  }

  async function command(kind, fields = {}, quiet = false) {
    if (!token || !connected && kind !== 'ping') return false;
    const session = token;
    try {
      const result = await post('/lan/command', { token: session, kind, round: state?.round, ...fields });
      if (session !== token) return false;
      if (!result.response.ok && !quiet) status.textContent = result.data.error;
      if (result.response.status === 404) {
        token = undefined;
        stream?.close();
        connected = false;
        drawRoom();
        connect();
      }
      return result.response.ok;
    } catch {
      if (session === token && !quiet) status.textContent = 'Connection interrupted. Try again when the room reconnects.';
      return false;
    }
  }

  async function connect() {
    if (token || connecting) return;
    connecting = true;
    try {
      const result = await post('/lan/connect', { build });
      if (result.response.status === 409 && build) {
        // The host restarted with a newer game, so this page has to match it.
        location.reload();
        return;
      }
      if (!result.response.ok) {
        status.textContent = result.data.error;
        return;
      }
      token = result.data.token;
      stream = new EventSource(`/lan/events?token=${encodeURIComponent(token)}`);
      stream.onmessage = ({ data }) => {
        const packet = JSON.parse(data);
        if (state?.you !== packet.you) lastMove = '';
        state = packet;
        connected = true;
        drawRoom();
        receive(state);
      };
      stream.onerror = () => {
        connected = false;
        drawRoom();
      };
    } catch {
      status.textContent = 'Waiting for the Wi-Fi room…';
    } finally {
      connecting = false;
    }
  }

  const changeShift = async kind => {
    if (!connected || !state?.host || changingShift || (kind === 'end') !== shiftExists()) return;
    wakeAudio();
    changingShift = start.disabled = resetButton.disabled = true;
    await command(kind);
    changingShift = false;
    start.disabled = resetButton.disabled = !connected;
  };
  start.addEventListener('click', () => changeShift(shiftExists() ? 'end' : 'start'));
  watch.addEventListener('click', async () => {
    if (await command('pick', { slot: null }) && shiftExists()) show(false);
  });
  close.addEventListener('click', () => {
    wakeAudio();
    show(false);
  });
  setInterval(() => token ? command('ping', {}, true) : connect(), 2000);
  addEventListener('pagehide', () => {
    if (!token) return;
    const body = new Blob([JSON.stringify({ token, kind: 'disconnect' })], { type: 'application/json' });
    navigator.sendBeacon('/lan/command', body);
    stream?.close();
    connected = false;
    token = undefined;
  });
  addEventListener('pageshow', connect);
  connect();

  // A reconnect can replay events already received on the previous stream.
  function receive(packet) {
    if (packet.round !== currentRound || packet.seed !== seed) {
      currentRound = packet.round;
      seed = packet.seed;
      eventCount = 0;
      eventIndex = 0;
      events = [];
      simulated = -1;
      skipping = false;
      playback = 0;
      lastMove = '';
      reset(seed);
      if (seed === null) show(true);
      else if (packet.you !== null || packet.host) show(false);
    }
    const fresh = packet.events.slice(Math.max(0, eventCount - packet.from));
    for (const event of fresh) events.push(event);
    eventCount = Math.max(eventCount, packet.from + packet.events.length);
  }

  return {
    get slot() { return connected ? state?.you ?? null : null; },
    get watchingRoom() { return !panel.hidden; },
    get connected() { return connected; },
    end: () => changeShift('end'),
    advance() {
      if (!state || seed === null || seed === undefined) return false;
      const now = performance.now();
      const elapsed = Math.min(.5, (now - lastAdvance) / 1000);
      lastAdvance = now;
      const replayUntil = now + 25;
      const target = state.tick;
      const behind = target - simulated;
      if (behind > skipAfter) skipping = true;
      else if (behind <= 6) skipping = false;
      // A late device plays faster until it catches up, but still draws every frame. Specials stay visible.
      playback = skipping || behind <= 3 ? behind : Math.min(behind, playback % 1 + elapsed / lanStep * (showing() === 'live' ? 3 : 1.5));
      let steps = Math.floor(playback);
      let scene = showing();
      let brief = 0;
      while (simulated < target && steps-- > 0) {
        const tick = ++simulated;
        const commands = [];
        while (eventIndex < events.length && events[eventIndex][0] <= tick) {
          commands.push(events[eventIndex++]);
        }
        if (simulate(tick === 0 ? 0 : lanStep, commands, skipping) === false) {
          simulated = target;
          eventIndex = events.length;
          break;
        }
        if (!skipping) {
          // Always draw the start of a zoom or attack, then no more than a third of a second per frame.
          const next = showing();
          if (next !== scene && next !== 'live') break;
          scene = next;
          if (scene === 'brief' && ++brief >= 10) break;
        }
        if (performance.now() >= replayUntil) break;
      }
      if (eventIndex) {
        events.splice(0, eventIndex);
        eventIndex = 0;
      }
      return skipping && simulated < target - 6;
    },
    async send(kind, fields, retry = false) {
      if (!shiftExists() || !panel.hidden || state?.you == null) return;
      const { round, you } = state;
      // One retry covers a Wi-Fi hiccup, so a special is never lost without a trace.
      if (!await command(kind, fields, true) && retry && state?.round === round && state.you === you) command(kind, fields, true);
    },
    move(x, y, force = false) {
      if (!shiftExists()) return;
      if (force && movePending) {
        forceStop = true;
        return;
      }
      const roundedX = Math.round(x * 100) / 100;
      const roundedY = Math.round(y * 100) / 100;
      const movement = `${roundedX},${roundedY}`;
      const now = performance.now();
      if (movement === lastMove || movePending || !force && now - lastMoveAt < 30) return;
      movePending = true;
      lastMoveAt = now;
      const sendingRound = state.round;
      command('move', { x: roundedX, y: roundedY }, true).then(sent => {
        if (sent && state?.round === sendingRound && state.you === 0) lastMove = movement;
        movePending = false;
        if (forceStop) {
          forceStop = false;
          this.move(0, 0, true);
        }
      });
    },
  };
}
