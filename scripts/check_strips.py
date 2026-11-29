import re

with open('frontend/src/lib/sampleData.ts', 'r', encoding='utf-8') as f:
    text = f.read()

m1 = re.search(r'vae_interpolate_strip:\s*"([^"]+)"', text)
m2 = re.search(r'vae_urbanized:\s*"([^"]+)"', text)

if m1:
    val = m1.group(1)
    print('vae_interpolate_strip len:', len(val), 'prefix:', val[:40])
else:
    print('vae_interpolate_strip not found')

if m2:
    val = m2.group(1)
    print('vae_urbanized len:', len(val), 'prefix:', val[:40])
else:
    print('vae_urbanized not found')
