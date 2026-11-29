import hashlib
import json
import os
import urllib.request
from pathlib import Path

for name, asset in json.loads(Path('/app/voices.json').read_text()).items():
    target = Path('/voices') / name
    if target.exists() and hashlib.file_digest(target.open('rb'), 'sha256').hexdigest() == asset['sha256']:
        continue
    temp = target.with_suffix(target.suffix + '.part')
    urllib.request.urlretrieve(asset['url'], temp)
    if hashlib.file_digest(temp.open('rb'), 'sha256').hexdigest() != asset['sha256']:
        raise ValueError(f'Voice checksum mismatch: {name}')
    os.replace(temp, target)
