"""Serve the game and order inputs for one shared Wi-Fi room using Python 3."""

import hashlib
import ipaddress
import json
import math
import secrets
import socket
import time
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from urllib.parse import parse_qs, urlsplit


TICKS_PER_SECOND = 30
PLAYER_COUNT = 11
SPECIALS = tuple(f'special{number}' for number in range(1, 6))
SESSION_TIMEOUT = 8


@dataclass
class Session:
    host: bool
    seen: float
    slot: int | None = None


class Room:
    def __init__(self):
        self.lock = Lock()
        self.sessions = {}
        self.slots = [None] * PLAYER_COUNT
        self.seed = None
        self.round = 0
        self.started = 0
        self.events = []
        self.last_input = {}

    def tick(self, now):
        return int((now - self.started) * TICKS_PER_SECOND) if self.seed is not None else 0

    def event(self, now, slot, kind, *values):
        if self.seed is not None:
            self.events.append([self.tick(now) + 1, slot, kind, *values])

    def set_slot(self, token, slot, now):
        session = self.sessions[token]
        if slot == session.slot:
            return
        if session.slot is not None:
            self.slots[session.slot] = None
            self.last_input.pop(session.slot, None)
            self.event(now, session.slot, 'left')
        session.slot = slot
        if slot is not None:
            self.slots[slot] = token
            self.event(now, slot, 'joined')

    def expire(self, now):
        for token, session in list(self.sessions.items()):
            if now - session.seen > SESSION_TIMEOUT:
                self.set_slot(token, None, now)
                del self.sessions[token]

    def connect(self, local):
        with self.lock:
            now = time.monotonic()
            self.expire(now)
            if len(self.sessions) >= 48:
                return None
            token = secrets.token_urlsafe(24)
            self.sessions[token] = Session(local, now)
            return token

    def command(self, data):
        with self.lock:
            now = time.monotonic()
            self.expire(now)
            token = data.get('token')
            session = self.sessions.get(token) if isinstance(token, str) else None
            if session is None:
                return 404, 'Reconnect to the room.'
            session.seen = now
            command = data.get('kind')
            slot = session.slot
            if command == 'ping':
                pass
            elif command == 'disconnect':
                self.set_slot(token, None, now)
                del self.sessions[token]
            elif command == 'pick':
                choice = data.get('slot')
                if choice is not None and (type(choice) is not int or not 0 <= choice < PLAYER_COUNT):
                    return 400, 'Choose a character from the roster.'
                if choice is not None and self.slots[choice] not in (None, token):
                    return 409, 'That character was just taken.'
                self.set_slot(token, choice, now)
            elif command in ('start', 'end'):
                if not session.host:
                    return 403, 'Only the host can start or end the shift.'
                if data.get('round') != self.round or (command == 'start') != (self.seed is None):
                    return 409, 'The room has already changed. Try again.'
                self.round += 1
                self.last_input.clear()
                if command == 'start':
                    self.seed = secrets.randbits(32)
                    self.started = now
                    self.events = [[0, i, 'joined'] for i, player in enumerate(self.slots) if player]
                else:
                    self.seed = None
                    self.started = 0
                    self.events.clear()
            elif command in ('move', 'lash', 'small', 'heavy', *SPECIALS):
                if slot is None or self.seed is None or data.get('round') != self.round:
                    return 409, 'That character or shift is no longer active.'
                if command not in SPECIALS and (slot == 0) != (command in ('move', 'lash')):
                    return 400, 'That character cannot use this control.'
                if command == 'move':
                    x, y = data.get('x'), data.get('y')
                    if not all(type(value) in (int, float) and -1 <= value <= 1 and math.isfinite(value) for value in (x, y)):
                        return 400, 'Invalid movement.'
                    values = (x, y)
                elif command == 'lash':
                    target = data.get('target')
                    if target is not None and (type(target) is not int or not 1 <= target < PLAYER_COUNT):
                        return 400, 'Invalid lash target.'
                    values = (target,)
                else:
                    values = ()
                tick = self.tick(now)
                recent = self.last_input.setdefault(slot, {})
                if recent.get(command) != tick:
                    self.event(now, slot, command, *values)
                    recent[command] = tick
                elif command == 'move':
                    # Keep the latest position of the stick, including a release in the same tick.
                    for event in reversed(self.events):
                        if event[:3] == [tick + 1, slot, 'move']:
                            event[3:] = values
                            break
            else:
                return 403, 'Unknown control.'
            return 200, ''

    def snapshot(self, token, round_number, offset):
        with self.lock:
            now = time.monotonic()
            self.expire(now)
            session = self.sessions.get(token)
            if session is None:
                return None
            # Only publish inputs once their tick is final.
            tick = self.tick(now)
            start = offset if round_number == self.round else 0
            end = len(self.events)
            while end > start and self.events[end - 1][0] > tick:
                end -= 1
            return {
                'round': self.round, 'seed': self.seed, 'tick': tick,
                'from': start, 'events': self.events[start:end],
                'slots': [player is not None for player in self.slots],
                'you': session.slot, 'host': session.host,
            }


class GameRequest(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    timeout = 12

    def setup(self):
        super().setup()
        self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)

    def log_message(self, *_):
        pass

    def respond(self, status, content_type, body):
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)

    def json_response(self, status, data):
        self.respond(status, 'application/json', json.dumps(data).encode())

    def do_HEAD(self):
        if urlsplit(self.path).path in ('/', '/Sprint%20Panic.html'):
            self.respond(200, 'text/html; charset=utf-8', self.server.game)
        else:
            self.send_error(404)

    def do_GET(self):
        url = urlsplit(self.path)
        if url.path in ('/', '/Sprint%20Panic.html'):
            self.respond(200, 'text/html; charset=utf-8', self.server.game)
        elif url.path == '/lan/events':
            self.stream(parse_qs(url.query).get('token', [''])[0])
        else:
            self.send_error(404)

    def do_POST(self):
        if self.path not in ('/lan/connect', '/lan/command'):
            self.send_error(404)
            return
        origin = self.headers.get('Origin')
        if origin and origin != 'http://' + self.headers.get('Host', ''):
            self.send_error(403)
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 1 <= length <= 1024 or self.headers.get_content_type() != 'application/json':
                raise ValueError
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError
        except (ValueError, TimeoutError):
            self.close_connection = True
            self.json_response(400, {'error': 'Invalid room request.'})
            return
        if self.path == '/lan/connect':
            if data.get('build') != self.server.build:
                self.json_response(409, {'error': 'The game was updated. Reload this page to join.'})
                return
            token = self.server.room.connect(ipaddress.ip_address(self.client_address[0]).is_loopback)
            if token:
                self.json_response(200, {'token': token})
            else:
                self.json_response(503, {'error': 'The room is full.'})
        else:
            status, error = self.server.room.command(data)
            self.json_response(status, {'error': error} if error else {})

    def stream(self, token):
        round_number, offset = -1, 0
        previous = None
        snapshot = self.server.room.snapshot(token, round_number, offset)
        if snapshot is None:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/event-stream')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Connection', 'close')
        self.end_headers()
        self.close_connection = True
        last_write = 0
        try:
            while snapshot is not None:
                now = time.monotonic()
                state = (snapshot['round'], snapshot['tick'], snapshot['slots'], snapshot['you'])
                if state != previous or now - last_write >= 2:
                    self.wfile.write(('data: ' + json.dumps(snapshot, separators=(',', ':')) + '\n\n').encode())
                    previous, last_write = state, now
                round_number = snapshot['round']
                offset = snapshot['from'] + len(snapshot['events'])
                time.sleep(1 / TICKS_PER_SECOND)
                snapshot = self.server.room.snapshot(token, round_number, offset)
        except (ConnectionError, TimeoutError):
            pass


class GameServer(ThreadingHTTPServer):
    allow_reuse_address = not hasattr(socket, 'SO_EXCLUSIVEADDRUSE')

    def server_bind(self):
        if hasattr(socket, 'SO_EXCLUSIVEADDRUSE'):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def prepare_game(page):
    """Switch the page to Wi-Fi play and stamp it, so tabs from an older version can be turned away."""
    build = hashlib.sha256(page).hexdigest()[:12]
    tags = f'<meta name="sprint-mode" content="lan"><meta name="sprint-build" content="{build}">'
    return build, page.replace(b'<meta name="sprint-mode" content="offline">', tags.encode(), 1)


def main():
    game_file = Path(__file__).resolve().parent.parent / 'play' / 'Sprint Panic.html'
    build, game = prepare_game(game_file.read_bytes())
    for port in range(8765, 8771):
        try:
            server = GameServer(('0.0.0.0', port), GameRequest)
            break
        except OSError:
            continue
    else:
        raise SystemExit('Could not start the game. All six local ports are in use.')
    with server:
        server.build, server.game = build, game
        server.room = Room()
        print('SPRINT PANIC! Wi-Fi room')
        print(f'Host on this computer: http://localhost:{port}/')
        print('Players on the same Wi-Fi: open one of these addresses on your device.')
        try:
            addresses = {entry[4][0] for entry in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)}
        except socket.gaierror:
            addresses = set()
        private = [ip for ip in sorted(map(ipaddress.IPv4Address, addresses)) if ip.is_private and not ip.is_loopback and not ip.is_link_local]
        for ip in private or ['YOUR-PC-IP']:
            print(f'  http://{ip}:{port}/')
        print('If Windows Firewall prompts you, allow access on your private network.')
        if port > 8765:
            print(f'Another program is already using port {port - 1}. If it is an older game window, close it so nobody joins the old room.')
        print('Keep this window open while playing. Press Ctrl+C to close the room.')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
