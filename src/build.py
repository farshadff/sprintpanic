import argparse
import base64
import os
import shutil
import subprocess
from pathlib import Path


root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description='Build the offline Sprint Panic HTML.')
parser.add_argument('--esbuild', type=Path, help='Use an existing esbuild 0.25.11 executable.')
args = parser.parse_args()
if args.esbuild:
    command = [str(args.esbuild.resolve())]
else:
    npx = shutil.which('npx.cmd' if os.name == 'nt' else 'npx')
    if not npx:
        parser.error('Install Node.js/npm or provide an esbuild executable with --esbuild.')
    command = [npx, '--yes', 'esbuild@0.25.11']

bundle = subprocess.run([
    *command, './game.js', '--bundle', '--minify', '--format=iife',
    '--alias:three=./deps/three/build/three.module.js',
], cwd=root, check=True, stdout=subprocess.PIPE)
dependencies = root / 'deps'
page = (root / 'game-page.html').read_text(encoding='utf-8')

for token, family, file in (
    ('__VAZIRMATN_FONT__', 'vazirmatn', 'vazirmatn-variable.woff2'),
):
    font = (dependencies / family / 'files' / file).read_bytes()
    page = page.replace(token, base64.b64encode(font).decode('ascii'))

licenses = '\n\n'.join(
    f'{name}\n{(dependencies / name / "LICENSE").read_text(encoding="utf-8")}'
    for name in ('three', 'vazirmatn')
)
game = bundle.stdout.decode('utf-8')


def brand_file(name):
    return base64.b64encode((root / 'brand' / name).read_bytes()).decode('ascii')


# The official BackHome logo files, used unmodified.
page = page.replace('__BACKHOME_TILE_PNG__', brand_file('backhome-logo-turquoise-fill.png'))
game = game.replace('__BACKHOME_LOGO_PNG__', brand_file('backhome-logo-transparent.png'))
for token, effect in (
    ('__LASH_CRACK_WAV__', 'lash-crack'),
    ('__DEVELOPER_YELP_WAV__', 'developer-yelp'),
    ('__CTO_YELP_WAV__', 'cto-yelp'),
    ('__CTO_SOB_WAV__', 'cto-sob-natural'),
    ('__MAHSHID_SCREAM_WAV__', 'mahshid-scream'),
    ('__JUNIOR_QUACK_WAV__', 'junior-quack'),
    ('__BANANA_BONK_WAV__', 'banana-bonk'),
    ('__DEMON_ROAR_WAV__', 'demon-roar'),
    ('__EARTHQUAKE_WAV__', 'earthquake'),
    ('__NASER_HIISH_WAV__', 'naser-hiish'),
    ('__MONEY_CRASH_WAV__', 'money-crash'),
    ('__TRUCK_DELIVERY_WAV__', 'truck-delivery'),
):
    wav = (root / 'sfx' / f'{effect}.wav').read_bytes()
    game = game.replace(token, base64.b64encode(wav).decode('ascii'))
page = page.replace('<!-- INLINED_GAME -->', f'<!--\n{licenses}\n-->\n<script>\n{game}\n</script>')
(root.parent / 'play' / 'Sprint Panic.html').write_text(page, encoding='utf-8')

print('Built play/Sprint Panic.html')
