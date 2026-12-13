# Poly Haven (CC0) modellar va HDRI ni yuklab oladi: glTF 2k
import json, os, sys, urllib.request
OUT = os.path.join(os.path.dirname(__file__), 'assets')
MODELS = ['vintage_video_camera', 'Camera_01', 'filmstrip_projector_8mm', 'flood_lights', 'portable_searchlight',
          'Megaphone_01', 'portable_cassette_player', 'vintage_radio_transceiver', 'projector_screen',
          'worn_metal_rack', 'metal_office_desk', 'old_military_crate', 'caged_hanging_light', 'television_02', 'retro_multimeter']
def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (asset-fetch)'})
    with urllib.request.urlopen(req) as r: return r.read()
for m in MODELS:
    d = os.path.join(OUT, m); os.makedirs(d, exist_ok=True)
    files = json.loads(get(f'https://api.polyhaven.com/files/{m}'))
    g = files['gltf'].get('2k') or files['gltf'].get('1k')
    g = g['gltf']
    open(os.path.join(d, os.path.basename(g['url'])), 'wb').write(get(g['url']))
    for rel, info in g.get('include', {}).items():
        p = os.path.join(d, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, 'wb').write(get(info['url']))
    print('ok', m, flush=True)
# tekstura: beton pol
for tex in ['concrete_floor_worn_001']:
    d = os.path.join(OUT, tex); os.makedirs(d, exist_ok=True)
    files = json.loads(get(f'https://api.polyhaven.com/files/{tex}'))
    for k in ['Diffuse', 'Rough', 'nor_gl']:
        if k in files:
            u = files[k]['2k']['jpg']['url']; open(os.path.join(d, k + '.jpg'), 'wb').write(get(u))
    print('ok', tex)
