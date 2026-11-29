import json
import re

with open('frontend/src/lib/sampleData.ts', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for line in lines[:20]:
    m = re.match(r'^\s*(\w+):', line)
    if m:
        print("Key:", m.group(1))
