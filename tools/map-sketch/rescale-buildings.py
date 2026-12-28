"""Shrink the Ohio map's building footprints to published sizes.

Usage: python3 -I rescale.py /path/to/map.json
Each building keeps its centre. The traced outline is kept as tracedPolygon.
Features that name a building (landmarks, restrooms, stages) move with it.
"""
import json
import re
import statistics
import sys

SQFT = 0.092903
FT = 0.3048
RATE = 'https://www.ohioexpocenter.com/p/planevent/pricing'

# id: (kind, value, allowance, confidence, basis)
#   kind 'dims': value is (length ft, width ft), outer size
#   kind 'area': value is published sq ft, allowance multiplies it up to an outer footprint
KNOWN = {
    'denny-hales-arena': ('dims', (300, 128), 1.0, 'high', 'Published outer size, 300 ft by 128 ft.'),
    'rhodes-center': ('dims', (290, 150), 1.0, 'medium', 'Read off the venue floor plan: two halls 96 ft and 138 ft long and 70 to 72 ft wide, beside a cafeteria 100 ft by 65 ft.'),
    'bricker-marketplace': ('area', 155000, 1.05, 'medium', 'Published event floor, 155,000 sq ft, plus 5% for walls.'),
    'brown-sheep-building': ('area', 104000, 1.05, 'medium', 'Published event floor, 104,000 sq ft, plus 5% for walls.'),
    'kasich-hall': ('area', 75000, 1.30, 'medium', 'Published exhibit floor, 75,000 sq ft, plus 30% for the lobby, meeting rooms and cafe.'),
    'lausche-youth-space': ('area', 52000, 1.10, 'medium', 'Published event floor, 52,000 sq ft, plus 10%.'),
    'oneill-swine-building': ('area', 78000, 1.05, 'medium', 'Published event floor, 78,000 sq ft, plus 5% for walls.'),
    'voinovich-livestock-center': ('area', 71000, 1.10, 'medium', 'Published event floor, 71,000 sq ft, plus 10% for the annex and rooms.'),
    'machinery-social-hall': ('area', 36288, 1.0, 'medium', 'Published floor of the North Commercial pavilion, 36,288 sq ft. Which pavilion is which is our matching.'),
    'rabbit-and-poultry': ('area', 36288, 1.0, 'medium', 'Published floor of the Poultry Pavilion, 36,288 sq ft. Which pavilion is which is our matching.'),
    'fair-flea-market': ('area', 25740, 1.0, 'medium', 'Published floor of the South Commercial pavilion, 25,740 sq ft. Which pavilion is which is our matching.'),
    'celeste-center': ('area', 60000, 1.35, 'low', 'Published open floor, 60,000 sq ft, plus 35% for backstage, lobby and walls. The allowance is a guess.'),
    'agriculture-center': ('area', 177491, 0.85, 'low', 'Published total, 177,491 sq ft, of which 100,760 is exhibit floor. Taken as 85% on the ground. The share is a guess.'),
    'gilligan-complex': ('area', 140000, 1.10, 'low', 'Published south half, 70,000 sq ft, doubled, plus 10%.'),
    'cooper-arena': ('area', 14212, 2.5, 'low', 'Published arena floor only, 14,212 sq ft. Multiplied by 2.5 for seating and walls, which is a guess.'),
    'taft-coliseum': ('area', 25200, 3.2, 'low', 'Published arena floor only, 25,200 sq ft. Multiplied by 3.2 for seating, concourses and wings, which is a guess.'),
    'practice-ring': ('area', 40660, 1.0, 'low', 'Published size of the paddock, 40,660 sq ft. That the paddock is this ring is our matching.'),
    'ohio-showcase': ('area', 14000, 1.0, 'low', 'No building size is published, only rooms of 1,866, 4,868 and 4,293 sq ft. Taken as about 14,000 sq ft on the ground, which is a guess.'),
}
SERVICE_FACTOR = 0.45  # small service buildings are drawn the most oversized on the visitor map


def area(poly):
    a = 0.0
    for i, (x1, y1) in enumerate(poly):
        x2, y2 = poly[(i + 1) % len(poly)]
        a += x1 * y2 - x2 * y1
    return abs(a) / 2


def main(path):
    text = open(path, encoding='utf-8').read()
    m = json.loads(text)
    B = m['buildings']
    if any('tracedPolygon' in b for b in B):
        sys.exit('already rescaled: tracedPolygon is present')

    plan = {}
    for b in B:
        poly = b['polygon']
        xs = [p[0] for p in poly]
        ys = [p[1] for p in poly]
        w, h = max(xs) - min(xs), max(ys) - min(ys)
        if b['id'] in KNOWN:
            kind, value, allow, conf, basis = KNOWN[b['id']]
            if kind == 'dims':
                L, W = value[0] * FT, value[1] * FT
                sx, sy = (L / w, W / h) if w >= h else (W / w, L / h)
            else:
                f = (value * allow * SQFT / area(poly)) ** 0.5
                sx = sy = f
            plan[b['id']] = dict(sx=min(sx, 1.0), sy=min(sy, 1.0), conf=conf, basis=basis, known=True)
    typical = statistics.median((p['sx'] * p['sy']) ** 0.5 for p in plan.values())
    for b in B:
        if b['id'] in plan:
            continue
        if b.get('kind') == 'service':
            f, basis = SERVICE_FACTOR, 'No published size. Small service buildings are drawn the most oversized on the visitor map, so this one is shrunk to 45% each way.'
        else:
            f, basis = typical, f'No published size. Shrunk by the typical factor of the buildings that have one, {typical:.2f} each way.'
        plan[b['id']] = dict(sx=f, sy=f, conf='low', basis=basis, known=False)

    centres = {}
    before = after = 0.0
    for b in B:
        poly = b['polygon']
        xs = [p[0] for p in poly]
        ys = [p[1] for p in poly]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        p = plan[b['id']]
        new = [[round(cx + (x - cx) * p['sx']), round(cy + (y - cy) * p['sy'])] for x, y in poly]
        before += area(poly)
        after += area(new)
        b['tracedPolygon'] = poly
        b['polygon'] = new
        nx = [q[0] for q in new]
        ny = [q[1] for q in new]
        b['size'] = {
            'meters': [max(nx) - min(nx), max(ny) - min(ny)],
            'shrunkBy': [round(p['sx'], 2), round(p['sy'], 2)],
            'basis': p['basis'],
            'source': RATE if p['known'] and b['id'] != 'rhodes-center' else ('https://www.ohioexpocenter.com/p/planevent/buildings-and-floorplans/rhodes-center' if b['id'] == 'rhodes-center' else None),
            'confidence': p['conf'],
        }
        centres[b['id']] = (cx, cy, p['sx'], p['sy'])

    moved = 0

    def walk(node):
        nonlocal moved
        if isinstance(node, dict):
            bid = node.get('building')
            if bid in centres and isinstance(node.get('at'), list) and node is not None:
                cx, cy, sx, sy = centres[bid]
                x, y = node['at'][:2]
                node['at'] = [round(cx + (x - cx) * sx), round(cy + (y - cy) * sy)]
                moved += 1
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for v in node:
                walk(v)

    for key, val in m.items():
        if key != 'buildings':
            walk(val)

    m['about']['buildingSizes'] = (
        'Building footprints were traced from the visitor map, which draws buildings larger than life. On December 27, 2026 each was '
        'shrunk about its centre to a published size where one exists and by a typical factor where none does. The traced outline is '
        'kept as tracedPolygon, and size records the basis and confidence. See docs/research/notes/design/ohio_building_sizes.md.'
    )

    out = json.dumps(m, indent=2, ensure_ascii=False)
    out = re.sub(r'\[\s*(-?\d+(?:\.\d+)?(?:,\s*-?\d+(?:\.\d+)?)*)\s*\]', lambda mo: '[' + re.sub(r'\s+', ' ', mo.group(1)) + ']', out)
    out = re.sub(r'\[\s*((?:\[[^\[\]]*\](?:,\s*)?)+)\s*\]', lambda mo: '[' + re.sub(r'\s*\n\s*', ' ', mo.group(1)).strip() + ']', out)
    json.loads(out)
    open(path, 'w', encoding='utf-8').write(out + '\n')

    print(f'typical factor {typical:.3f}; features moved with their building: {moved}')
    print(f'total building area: {before:,.0f} sq m before, {after:,.0f} sq m after ({after / SQFT:,.0f} sq ft)')
    for b in B:
        s = b['size']
        print(f"{b['id']:28s} {s['meters'][0]:4d} x {s['meters'][1]:4d} m  x{s['shrunkBy'][0]:.2f}/{s['shrunkBy'][1]:.2f}  {s['confidence']}")


if __name__ == '__main__':
    main(sys.argv[1])
