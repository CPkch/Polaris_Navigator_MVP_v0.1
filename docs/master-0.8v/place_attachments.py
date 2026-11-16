# 마스터 PDF에 첨부된 파일을 manifest.json대로 저장소에 놓는다. 이미 있는 파일은 건너뛴다.
# 쓰는 법: pip install pypdf  →  저장소 맨 위에서  python3 place_attachments.py <마스터 PDF 경로>
import json
import os
import sys

from pypdf import PdfReader

reader = PdfReader(sys.argv[1])
files = {name: data[0] for name, data in reader.attachments.items()}
manifest = json.loads(files["manifest.json"])
for name, path in manifest.items():
    if os.path.exists(path):
        print("건너뜀(이미 있음):", path)
        continue
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "wb") as f:
        f.write(files[name])
    print(name, "->", path)
