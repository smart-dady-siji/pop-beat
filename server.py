"""
Block Pop 로컬 & 모바일 테스트 서버 (Python 표준 라이브러리만 사용, 추가 설치 0MB)
- 정적 파일(www/) 서빙 + 멀티스레드 처리
- 실시간 점수 / 로그라이크 / 최대 콤보 리더보드 JSON API (/api/leaderboard)
"""
import argparse
import functools
import http.server
import json
import os
import socket
import socketserver
import threading
import time

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.environ.get('DATA_DIR', ROOT_DIR)
os.makedirs(DATA_DIR, exist_ok=True)
LEADERBOARD_PATH = os.path.join(DATA_DIR, 'leaderboard.json')
CHALLENGES_PATH = os.path.join(DATA_DIR, 'pvp_challenges.json')
LB_LOCK = threading.Lock()
PVP_LOCK = threading.Lock()
PVP_ROOMS = {}  # code -> room dict


def load_challenges():
    if not os.path.exists(CHALLENGES_PATH):
        return {}
    try:
        with open(CHALLENGES_PATH, 'r', encoding='utf-8') as f:
            data = json.load(f)
            if isinstance(data, dict):
                return data
    except Exception:
        pass
    return {}


def save_challenges(data):
    tmp = CHALLENGES_PATH + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, CHALLENGES_PATH)


def cleanup_old_rooms(now_ms):
    stale = [c for c, r in PVP_ROOMS.items() if now_ms - r.get('updatedAt', 0) > 15 * 60 * 1000]
    for c in stale:
        PVP_ROOMS.pop(c, None)


def gen_room_code():
    for _ in range(50):
        code = str(1000 + (int.from_bytes(os.urandom(2), 'big') % 9000))
        if code not in PVP_ROOMS:
            return code
    return str(int(time.time()) % 9000 + 1000)


def gen_challenge_id():
    alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    raw = os.urandom(6)
    return ''.join(alphabet[b % len(alphabet)] for b in raw)


def evaluate_room(room, now_ms):
    if room['status'] != 'playing':
        return
    elapsed = (now_ms - room['startAt']) / 1000.0
    h = room['host']
    g = room['guest']
    h_alive = h['alive']
    g_alive = g['alive'] if g else False

    if elapsed >= room['duration'] or not h_alive or not g_alive:
        room['status'] = 'finished'
        room['finishedAt'] = now_ms
        if not h_alive and g_alive:
            room['winner'] = 'guest'
        elif h_alive and not g_alive:
            room['winner'] = 'host'
        elif h['score'] > g['score']:
            room['winner'] = 'host'
        elif g['score'] > h['score']:
            room['winner'] = 'guest'
        elif h['maxCombo'] > g['maxCombo']:
            room['winner'] = 'host'
        elif g['maxCombo'] > h['maxCombo']:
            room['winner'] = 'guest'
        else:
            room['winner'] = 'draw'


def load_leaderboard():
    if not os.path.exists(LEADERBOARD_PATH):
        return {'entries': []}
    try:
        with open(LEADERBOARD_PATH, 'r', encoding='utf-8') as f:
            data = json.load(f)
            if isinstance(data, dict) and isinstance(data.get('entries'), list):
                return data
    except Exception:
        pass
    return {'entries': []}


def save_leaderboard(data):
    tmp = LEADERBOARD_PATH + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, LEADERBOARD_PATH)


def build_rankings(entries, today_key=None):
    classic = sorted(
        [e for e in entries if e.get('mode') == 'classic'],
        key=lambda x: (-x.get('score', 0), -x.get('maxCombo', 0), x.get('ts', 0)),
    )[:20]

    roguelike = sorted(
        [e for e in entries if e.get('mode') == 'roguelike'],
        key=lambda x: (-x.get('score', 0), -x.get('round', 1), -x.get('maxCombo', 0), x.get('ts', 0)),
    )[:20]

    daily_pool = [e for e in entries if e.get('mode') == 'daily']
    if today_key:
        daily_pool = [e for e in daily_pool if e.get('dailyDate') == today_key]
    daily = sorted(
        daily_pool,
        key=lambda x: (-x.get('score', 0), -x.get('maxCombo', 0), x.get('ts', 0)),
    )[:20]

    timeattack = sorted(
        [e for e in entries if e.get('mode') == 'timeattack'],
        key=lambda x: (-x.get('score', 0), -x.get('maxCombo', 0), x.get('ts', 0)),
    )[:20]

    combo = sorted(
        [e for e in entries if e.get('maxCombo', 0) > 0],
        key=lambda x: (-x.get('maxCombo', 0), -x.get('score', 0), x.get('ts', 0)),
    )[:20]

    top_combo = combo[0]['maxCombo'] if combo else 0
    top_combo_name = combo[0]['name'] if combo else ''

    return {
        'classic': classic,
        'roguelike': roguelike,
        'daily': daily,
        'timeattack': timeattack,
        'combo': combo,
        'topCombo': top_combo,
        'topComboName': top_combo_name,
        'totalEntries': len(entries),
    }


class DevHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'application/javascript; charset=utf-8',
        '.mjs': 'application/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.html': 'text/html; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.svg': 'image/svg+xml',
        '.webmanifest': 'application/manifest+json',
    }

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        super().end_headers()

    def _send_json(self, payload, status=200):
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        path_only, _, query = self.path.partition('?')
        if path_only == '/healthz':
            self._send_json({'ok': True, 'app': 'POP BEAT!'})
            return
        if path_only == '/api/leaderboard':
            today_key = None
            for part in query.split('&'):
                if part.startswith('date='):
                    today_key = part.split('=', 1)[1][:10]
            with LB_LOCK:
                data = load_leaderboard()
            self._send_json(build_rankings(data['entries'], today_key))
            return

        if path_only.startswith('/api/pvp/challenge/'):
            cid = path_only.split('/api/pvp/challenge/', 1)[1].strip().upper()[:12]
            with PVP_LOCK:
                all_c = load_challenges()
                item = all_c.get(cid)
            if not item:
                self._send_json({'ok': False, 'error': '도전장을 찾을 수 없습니다.'}, 404)
                return
            self._send_json({'ok': True, 'challenge': item})
            return

        super().do_GET()

    def _read_json_body(self):
        length = int(self.headers.get('Content-Length', '0'))
        if length <= 0 or length > 16384:
            return None
        raw = self.rfile.read(length)
        return json.loads(raw.decode('utf-8'))

    def do_POST(self):
        path_only = self.path.split('?')[0]

        # === 실시간 1:1 방 대결 API ===
        if path_only == '/api/pvp/create':
            try:
                body = self._read_json_body() or {}
            except Exception:
                self._send_json({'ok': False, 'error': 'Invalid JSON'}, 400)
                return
            name = str(body.get('name', '플레이어')).strip()[:14] or '플레이어'
            duration = max(30, min(120, int(body.get('duration', 75) or 75)))
            now_ms = int(time.time() * 1000)
            with PVP_LOCK:
                cleanup_old_rooms(now_ms)
                code = gen_room_code()
                pid = f'h_{os.urandom(4).hex()}'
                seed = int.from_bytes(os.urandom(4), 'big')
                room = {
                    'code': code,
                    'seed': seed,
                    'duration': duration,
                    'status': 'waiting',
                    'createdAt': now_ms,
                    'updatedAt': now_ms,
                    'startAt': 0,
                    'winner': None,
                    'host': {
                        'id': pid, 'name': name, 'score': 0, 'maxCombo': 0,
                        'alive': True, 'pendingAttacks': 0, 'attacksSent': 0, 'lastSeen': now_ms,
                    },
                    'guest': None,
                }
                PVP_ROOMS[code] = room
            self._send_json({'ok': True, 'code': code, 'playerId': pid, 'role': 'host', 'seed': seed, 'duration': duration})
            return

        if path_only == '/api/pvp/join':
            try:
                body = self._read_json_body() or {}
            except Exception:
                self._send_json({'ok': False, 'error': 'Invalid JSON'}, 400)
                return
            code = str(body.get('code', '')).strip()[:8]
            name = str(body.get('name', '도전자')).strip()[:14] or '도전자'
            now_ms = int(time.time() * 1000)
            with PVP_LOCK:
                cleanup_old_rooms(now_ms)
                room = PVP_ROOMS.get(code)
                if not room:
                    self._send_json({'ok': False, 'error': '존재하지 않는 방 코드입니다.'}, 404)
                    return
                if room['status'] != 'waiting' or room['guest'] is not None:
                    self._send_json({'ok': False, 'error': '이미 대결이 시작되었거나 만원인 방입니다.'}, 409)
                    return
                pid = f'g_{os.urandom(4).hex()}'
                room['guest'] = {
                    'id': pid, 'name': name, 'score': 0, 'maxCombo': 0,
                    'alive': True, 'pendingAttacks': 0, 'attacksSent': 0, 'lastSeen': now_ms,
                }
                room['status'] = 'playing'
                room['startAt'] = now_ms + 2200
                room['updatedAt'] = now_ms
                seed = room['seed']
                duration = room['duration']
                host_name = room['host']['name']
            self._send_json({
                'ok': True, 'code': code, 'playerId': pid, 'role': 'guest',
                'seed': seed, 'duration': duration, 'opponentName': host_name,
            })
            return

        if path_only == '/api/pvp/sync':
            try:
                body = self._read_json_body() or {}
            except Exception:
                self._send_json({'ok': False, 'error': 'Invalid JSON'}, 400)
                return
            code = str(body.get('code', '')).strip()[:8]
            pid = str(body.get('playerId', '')).strip()[:24]
            now_ms = int(time.time() * 1000)
            with PVP_LOCK:
                room = PVP_ROOMS.get(code)
                if not room:
                    self._send_json({'ok': False, 'error': 'Room closed'}, 404)
                    return
                if room['host']['id'] == pid:
                    role = 'host'
                    me = room['host']
                    opp = room['guest']
                elif room['guest'] and room['guest']['id'] == pid:
                    role = 'guest'
                    me = room['guest']
                    opp = room['host']
                else:
                    self._send_json({'ok': False, 'error': 'Invalid player'}, 403)
                    return

                me['lastSeen'] = now_ms
                room['updatedAt'] = now_ms
                if room['status'] == 'playing':
                    me['score'] = max(me['score'], max(0, int(body.get('score', 0) or 0)))
                    me['maxCombo'] = max(me['maxCombo'], max(0, int(body.get('maxCombo', 0) or 0)))
                    if body.get('alive') is False:
                        me['alive'] = False
                    b64 = body.get('board64')
                    if isinstance(b64, str) and len(b64) == 64:
                        me['board64'] = b64
                    atk = max(0, min(6, int(body.get('attackDelta', 0) or 0)))
                    if atk > 0 and opp:
                        opp['pendingAttacks'] = min(12, opp['pendingAttacks'] + atk)
                        me['attacksSent'] += atk

                incoming = me['pendingAttacks']
                me['pendingAttacks'] = 0
                evaluate_room(room, now_ms)

                countdown_ms = max(0, room['startAt'] - now_ms) if room['status'] == 'playing' else 0
                remaining = (
                    max(0.0, room['duration'] - max(0.0, (now_ms - room['startAt']) / 1000.0))
                    if room['status'] == 'playing'
                    else (0.0 if room['status'] == 'finished' else float(room['duration']))
                )
                payload = {
                    'ok': True,
                    'code': code,
                    'role': role,
                    'status': room['status'],
                    'seed': room['seed'],
                    'duration': room['duration'],
                    'countdownMs': countdown_ms,
                    'remainingSec': round(remaining, 2),
                    'incomingAttack': incoming,
                    'winner': room['winner'],
                    'me': {'name': me['name'], 'score': me['score'], 'maxCombo': me['maxCombo'], 'alive': me['alive'], 'attacksSent': me['attacksSent']},
                    'opponent': (
                        {
                            'name': opp['name'],
                            'score': opp['score'],
                            'maxCombo': opp['maxCombo'],
                            'alive': opp['alive'],
                            'attacksSent': opp['attacksSent'],
                            'board64': opp.get('board64', ''),
                        }
                        if opp else None
                    ),
                }
            self._send_json(payload)
            return

        # === 링크 도전장(동일 시드 1:1) API ===
        if path_only == '/api/pvp/challenge/create':
            try:
                body = self._read_json_body() or {}
            except Exception:
                self._send_json({'ok': False, 'error': 'Invalid JSON'}, 400)
                return
            name = str(body.get('name', '플레이어')).strip()[:14] or '플레이어'
            score = max(0, min(9999999, int(body.get('score', 0) or 0)))
            max_combo = max(0, min(999, int(body.get('maxCombo', 0) or 0)))
            lines = max(0, min(9999, int(body.get('linesCleared', 0) or 0)))
            seed = int(body.get('seed', 0) or 0) or int.from_bytes(os.urandom(4), 'big')
            duration = max(30, min(120, int(body.get('duration', 60) or 60)))
            now_ms = int(time.time() * 1000)

            with PVP_LOCK:
                all_c = load_challenges()
                cid = gen_challenge_id()
                while cid in all_c:
                    cid = gen_challenge_id()
                item = {
                    'id': cid,
                    'creatorName': name,
                    'creatorScore': score,
                    'creatorMaxCombo': max_combo,
                    'creatorLines': lines,
                    'seed': seed,
                    'duration': duration,
                    'createdAt': now_ms,
                    'attempts': [],
                }
                all_c[cid] = item
                # 최대 150개 유지
                if len(all_c) > 150:
                    oldest = sorted(all_c.keys(), key=lambda k: all_c[k].get('createdAt', 0))[:-150]
                    for k in oldest:
                        all_c.pop(k, None)
                save_challenges(all_c)
            self._send_json({'ok': True, 'id': cid, 'challenge': item})
            return

        if path_only.startswith('/api/pvp/challenge/') and path_only.endswith('/result'):
            cid = path_only.split('/api/pvp/challenge/', 1)[1].rsplit('/result', 1)[0].strip().upper()[:12]
            try:
                body = self._read_json_body() or {}
            except Exception:
                self._send_json({'ok': False, 'error': 'Invalid JSON'}, 400)
                return
            name = str(body.get('name', '도전자')).strip()[:14] or '도전자'
            score = max(0, min(9999999, int(body.get('score', 0) or 0)))
            max_combo = max(0, min(999, int(body.get('maxCombo', 0) or 0)))
            with PVP_LOCK:
                all_c = load_challenges()
                item = all_c.get(cid)
                if not item:
                    self._send_json({'ok': False, 'error': 'Not found'}, 404)
                    return
                outcome = 'win' if score > item['creatorScore'] else ('lose' if score < item['creatorScore'] else 'draw')
                item['attempts'].append({
                    'name': name, 'score': score, 'maxCombo': max_combo, 'outcome': outcome, 'ts': int(time.time() * 1000)
                })
                item['attempts'] = item['attempts'][-30:]
                save_challenges(all_c)
            self._send_json({'ok': True, 'outcome': outcome, 'challenge': item})
            return

        if path_only != '/api/leaderboard':
            self._send_json({'error': 'Not Found'}, 404)
            return

        try:
            body = self._read_json_body()
            if body is None:
                self._send_json({'error': 'Invalid payload size'}, 400)
                return
        except Exception:
            self._send_json({'error': 'Invalid JSON'}, 400)
            return

        name = str(body.get('name', '플레이어')).strip()[:14] or '플레이어'
        raw_mode = body.get('mode')
        mode = raw_mode if raw_mode in ('classic', 'roguelike', 'daily', 'timeattack') else 'classic'
        daily_date = str(body.get('dailyDate', '')).strip()[:10]
        score = max(0, min(9999999, int(body.get('score', 0) or 0)))
        max_combo = max(0, min(999, int(body.get('maxCombo', 0) or 0)))
        lines = max(0, min(99999, int(body.get('linesCleared', 0) or 0)))
        round_num = max(1, min(999, int(body.get('round', 1) or 1)))
        relics = body.get('relics', [])
        if not isinstance(relics, list):
            relics = []
        relics = [str(r)[:20] for r in relics[:12]]

        if score <= 0 and max_combo <= 0:
            self._send_json({'error': 'Empty score'}, 400)
            return

        entry = {
            'id': f'{int(time.time() * 1000)}_{os.urandom(3).hex()}',
            'name': name,
            'mode': mode,
            'dailyDate': daily_date,
            'score': score,
            'maxCombo': max_combo,
            'linesCleared': lines,
            'round': round_num,
            'relics': relics,
            'ts': int(time.time() * 1000),
        }

        with LB_LOCK:
            data = load_leaderboard()
            data['entries'].append(entry)
            if len(data['entries']) > 250:
                data['entries'] = sorted(
                    data['entries'],
                    key=lambda x: (-x.get('score', 0), -x.get('maxCombo', 0)),
                )[:250]
            save_leaderboard(data)
            rankings = build_rankings(data['entries'], daily_date or None)

        mode_list = rankings[mode]
        rank_idx = next((i + 1 for i, e in enumerate(mode_list) if e['id'] == entry['id']), None)
        combo_idx = next((i + 1 for i, e in enumerate(rankings['combo']) if e['id'] == entry['id']), None)

        self._send_json({
            'ok': True,
            'entry': entry,
            'scoreRank': rank_idx,
            'comboRank': combo_idx,
            'rankings': rankings,
        })


def get_lan_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(('8.8.8.8', 80))
            return s.getsockname()[0]
    except OSError:
        return None


def main():
    default_port = int(os.environ.get('PORT', '8000'))
    parser = argparse.ArgumentParser(description='POP BEAT! 웹·API 서버')
    parser.add_argument('--port', type=int, default=default_port, help='서버 포트 (기본: $PORT 또는 8000)')
    args = parser.parse_args()

    www_dir = os.path.join(ROOT_DIR, 'www')
    handler = functools.partial(DevHandler, directory=www_dir)

    class ReusableThreadingServer(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True

    with ReusableThreadingServer(('0.0.0.0', args.port), handler) as httpd:
        lan_ip = get_lan_ip()
        print('=' * 52)
        print('  POP BEAT! (팝비트) 서버 실행 중')
        print('=' * 52)
        print(f'  [PC 접속]     http://localhost:{args.port}')
        if lan_ip:
            print(f'  [폰 접속]     http://{lan_ip}:{args.port}  (같은 Wi-Fi)')
        print('  종료하려면 Ctrl + C 를 누르세요.')
        print('=' * 52)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print('\n서버를 종료했습니다.')


if __name__ == '__main__':
    main()
