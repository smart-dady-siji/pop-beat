"""
www/ 폴더의 HTML, CSS, JS 모듈을 스마트폰에서 파일 하나만 열어도
바로 실행되는 단일 파일(BlockPop_mobile.html)로 번들링합니다.
"""
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))
WWW = os.path.join(ROOT, 'www')
OUT = os.path.join(ROOT, 'BlockPop_mobile.html')

JS_ORDER = [
    'config.js',
    'shapes.js',
    'relics.js',
    'daily.js',
    'achievements.js',
    'missions.js',
    'skins.js',
    'audio.js',
    'bgm.js',
    'leaderboard.js',
    'pvp.js',
    'renderer.js',
    'game.js',
    'main.js',
]


def strip_module_syntax(code: str, filename: str) -> str:
    # Remove single-line and multi-line import statements
    code = re.sub(r'^\s*import\s+[\s\S]*?from\s+[\'"][^\'"]+[\'"];?\s*$', '', code, flags=re.MULTILINE)
    # Remove leading 'export ' keywords
    code = re.sub(r'^(\s*)export\s+(?=(?:const|let|var|function|class)\b)', r'\1', code, flags=re.MULTILINE)
    if filename == 'renderer.js':
        code = 'const DEFAULT_PALETTE = PALETTE;\n' + code
    return code.strip()


def build():
    with open(os.path.join(WWW, 'index.html'), 'r', encoding='utf-8') as f:
        html = f.read()

    with open(os.path.join(WWW, 'css', 'style.css'), 'r', encoding='utf-8') as f:
        css = f.read()

    js_parts = []
    for name in JS_ORDER:
        path = os.path.join(WWW, 'js', name)
        with open(path, 'r', encoding='utf-8') as f:
            raw = f.read()
        cleaned = strip_module_syntax(raw, name)
        js_parts.append(f'// === {name} ===\n{cleaned}')

    bundled_js = '(() => {\n' + '\n\n'.join(js_parts) + '\n})();'

    # Remove manifest/icon external links that don't apply in single-file mode
    html = re.sub(r'\s*<link rel="manifest"[^>]*>\s*', '\n', html)
    html = re.sub(r'\s*<link rel="icon"[^>]*>\s*', '\n', html)
    html = re.sub(r'\s*<link rel="apple-touch-icon"[^>]*>\s*', '\n', html)

    # Inline CSS
    html = html.replace(
        '<link rel="stylesheet" href="./css/style.css" />',
        f'<style>\n{css}\n</style>',
    )

    # Inline bundled JS (avoid closing script tag issues)
    safe_js = bundled_js.replace('</script>', '<\\/script>')
    html = html.replace(
        '<script type="module" src="./js/main.js"></script>',
        f'<script>\n{safe_js}\n</script>',
    )

    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(html)

    size_kb = os.path.getsize(OUT) / 1024
    print(f'Built: {OUT} ({size_kb:.1f} KB)')


if __name__ == '__main__':
    build()
