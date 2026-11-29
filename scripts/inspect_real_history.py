import json, os, glob

for p in glob.glob('outputs/*/history.json'):
    print('Found:', p)
    try:
        with open(p, 'r') as f:
            data = json.load(f)
            if isinstance(data, list) and len(data) > 0:
                print('Keys in first entry:', list(data[0].keys()))
                print('First entry:', data[0])
            elif isinstance(data, dict):
                print('Dict keys:', list(data.keys()))
    except Exception as e:
        print('Error:', e)
