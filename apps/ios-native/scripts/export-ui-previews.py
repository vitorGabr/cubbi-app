import base64
import io
import json
import sys
from pathlib import Path

from PIL import Image

root = Path(sys.argv[1]).resolve()
manifest_path = root / 'manifest.json'
if not manifest_path.exists():
    print('Preview manifest not available')
    raise SystemExit(0)

names = ('cubbi-preview-home-light', 'cubbi-preview-home-dark', 'cubbi-preview-auth-error', 'cubbi-preview-ui-error')
found = set()


def entries(value):
    if isinstance(value, dict):
        yield value
        for child in value.values():
            yield from entries(child)
    elif isinstance(value, list):
        for child in value:
            yield from entries(child)


for item in entries(json.loads(manifest_path.read_text())):
    exported = item.get('exportedFileName')
    if not isinstance(exported, str):
        continue
    label = ' '.join(str(item.get(key, '')) for key in ('suggestedHumanReadableName', 'name', 'attachmentName'))
    allowed = next((name for name in names if name in label), None)
    if not allowed or allowed in found:
        continue
    source = (root / exported).resolve()
    if root not in source.parents or not source.is_file():
        continue
    with Image.open(source) as screenshot:
        screenshot.thumbnail((720, 1200))
        data = io.BytesIO()
        screenshot.convert('RGB').save(data, format='JPEG', quality=76, optimize=True)
    encoded = base64.b64encode(data.getvalue()).decode('ascii')
    for index in range(0, len(encoded), 3000):
        print(f'CUBBI_PREVIEW:{allowed}:{index // 3000:04d}:{encoded[index:index + 3000]}')
    found.add(allowed)

print('Synthetic visual previews exported:', ', '.join(sorted(found)) or 'none')
