import hashlib
import json
import os
import urllib.request
from pathlib import Path


def valid(path, asset):
    if not path.is_file():
        return False
    with path.open('rb') as stream:
        if 'sha256' in asset:
            return hashlib.file_digest(stream, 'sha256').hexdigest() == asset['sha256']
        digest = hashlib.sha1(f'blob {path.stat().st_size}\0'.encode())
        digest.update(stream.read())
        return digest.hexdigest() == asset['git_blob']


for name, asset in json.loads(Path('/app/voices.json').read_text()).items():
    target = Path('/voices') / name
    if valid(target, asset):
        continue
    temp = target.with_suffix(target.suffix + '.part')
    urllib.request.urlretrieve(asset['url'], temp)
    if not valid(temp, asset):
        raise ValueError(f'Voice checksum mismatch: {name}')
    os.replace(temp, target)
