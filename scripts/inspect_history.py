import re

with open('backend/api.py', 'r', encoding='utf-8') as f:
    text = f.read()

m = re.search(r'@app\.get\(["\']/history/\{model_name\}["\'].*?def [^\n]+.*?(?=@app|\Z)', text, re.DOTALL)
if m:
    print(m.group(0)[:1200])
else:
    print("Not found")
