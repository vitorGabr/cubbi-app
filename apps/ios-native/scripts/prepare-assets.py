import base64
import hashlib
import io
import json
import shutil
import tarfile
import urllib.request
from pathlib import Path

from PIL import Image

APP = Path(__file__).resolve().parents[1]
ROOT = APP.parents[1]
RESOURCES = APP / 'App' / 'Resources'
CATALOG = RESOURCES / 'Assets.xcassets'
FONTS = RESOURCES / 'Fonts'
FONT_URL = 'https://registry.npmjs.org/@expo-google-fonts/plus-jakarta-sans/-/plus-jakarta-sans-0.4.2.tgz'
FONT_SHA512 = '6LYVmVGwjQvH+uzzWlVc9+oMj4lkNQ41aymVDjO+x8aFk8kCye20wOyLomYMZaMezA++Uf1mZRCw3W3Fy/hxEA=='
WEIGHTS = ['400Regular', '500Medium', '600SemiBold', '700Bold', '800ExtraBold']


def write_json(path, payload):
    path.write_text(json.dumps(payload, indent=2) + '\n', encoding='utf-8')


def image_set(name, source):
    target = CATALOG / (name + '.imageset')
    target.mkdir()
    with Image.open(source) as image:
        image.save(target / 'image.png', 'PNG')
    write_json(target / 'Contents.json', {
        'images': [{'idiom': 'universal', 'filename': 'image.png'}],
        'info': {'author': 'xcode', 'version': 1},
    })


def app_icon():
    target = CATALOG / 'AppIcon.appiconset'
    target.mkdir()
    icons = []
    for appearance, source in [(None, 'icon.png'), ('dark', 'icon-dark.png'), ('tinted', 'icon-tinted.png')]:
        with Image.open(ROOT / 'assets' / 'images' / source) as image:
            if image.size != (1024, 1024):
                raise ValueError('App icon must be 1024x1024')
            (image.convert('RGB') if appearance is None else image).save(target / source, 'PNG')
        entry = {'idiom': 'universal', 'platform': 'ios', 'size': '1024x1024', 'filename': source}
        if appearance:
            entry['appearances'] = [{'appearance': 'luminosity', 'value': appearance}]
        icons.append(entry)
    write_json(target / 'Contents.json', {'images': icons, 'info': {'author': 'xcode', 'version': 1}})


def fonts():
    FONTS.mkdir(exist_ok=True)
    with urllib.request.urlopen(FONT_URL, timeout=45) as response:
        data = response.read()
    digest = base64.b64encode(hashlib.sha512(data).digest()).decode()
    if digest != FONT_SHA512:
        raise ValueError('Locked font package checksum mismatch')
    with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as archive:
        for weight in WEIGHTS:
            name = f'PlusJakartaSans_{weight}.ttf'
            (FONTS / name).write_bytes(archive.extractfile(f'package/{weight}/{name}').read())
        (FONTS / 'OFL-PlusJakartaSans.txt').write_bytes(archive.extractfile('package/LICENSE_FONT').read())


def main():
    if CATALOG.exists():
        shutil.rmtree(CATALOG)
    CATALOG.mkdir(parents=True)
    write_json(CATALOG / 'Contents.json', {'info': {'author': 'xcode', 'version': 1}})
    assets = ROOT / 'assets'
    for size in ['96', '256', '384', '768']:
        for source in sorted((assets / 'icons-3d' / size).glob('*.webp')):
            image_set(f'icon-3d-{source.stem}-{size}', source)
    for prefix, directory in [('bibi', assets / 'mascot' / 'bibi'), ('onboarding', assets / 'onboarding')]:
        for source in sorted(directory.glob('*.webp')):
            image_set(f'{prefix}-{source.stem}', source)
    for size in ['128', '256']:
        for source in sorted((assets / 'nav' / size).glob('*.webp')):
            image_set(f'nav-{source.stem}-{size}', source)
    image_set('brand-mark', assets / 'images' / 'app-icon-mark-light-512.webp')
    for size in ['128', '512']:
        image_set(f'brand-mark-green-{size}', assets / 'images' / f'app-icon-mark-{size}.webp')
        image_set(f'brand-mark-light-{size}', assets / 'images' / f'app-icon-mark-light-{size}.webp')
    app_icon()
    fonts()
    print(f'Generated {len(list(CATALOG.glob("*.imageset")))} image sets and original brand fonts.')


if __name__ == '__main__':
    main()
