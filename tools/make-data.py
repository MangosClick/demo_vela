"""One-off (already run): turn research/services.json (scraped reference copy) into services data,
rebranded, with home-card fields added.

content/services.json is now edited through the CMS, so this script refuses to run unless
--force is given: re-running it would overwrite the client's edits. Its output also lacks the
fields the CMS added (images, SEO), so the build will reject it until those are restored."""
import json, re, sys

if '--force' not in sys.argv[1:]:
    print('Refusing to overwrite content/services.json: it is edited through the CMS. '
          'Re-run with --force only if you really mean to replace it.', file=sys.stderr)
    sys.exit(1)

SRC = 'research/services.json'
OUT = 'content/services.json'
PATIENTS = {'Sophia': 'Grace', 'Jessica': 'Nadia', 'Samantha': 'Priya', 'Amelia': 'Chloe', 'Amanda': 'Isla'}
AVATAR = {'Grace': 1, 'Nadia': 2, 'Priya': 3, 'Chloe': 4, 'Isla': 5}

# Home card order, number, title split (grotesk + serif) and card description.
CARDS = [
    ('aesthetic-dentistry', 'Aesthetic', 'dentistry', 'Is a harmonious combination of art, science and experience to create your perfect smile.'),
    ('veneers', 'Veneers', '', 'Elimination of aesthetic defects of the front teeth: correction of shape, color, elimination of gaps between the teeth.'),
    ('wisdom-tooth-extraction', 'Wisdom tooth', 'extraction', 'Wisdom tooth extraction is not scary: doctors at Vela Dental offer professional help.'),
    ('implantation', 'Implantation', '', 'Solving the problem of missing one, several or all teeth. Maximum preservation of existing teeth.'),
    ('orthodontic-treatment', 'Orthodontic', 'treatment', 'Solving problems of the maxillofacial skeleton (teeth alignment, bite correction, joint dysfunction).'),
    ('professional-hygiene', 'Professional', 'hygiene', 'Procedures designed to prevent the onset and progression of oral diseases.'),
    ('teeth-whitening', 'Teeth', 'whitening', 'Hardware whitening, color improvement by 1-2 tones, and in-chair whitening systems.'),
    ('surgical-dentistry', 'Surgical', 'dentistry', 'The most modern methods of surgical dentistry. Tooth extraction. Treatment of bone loss.'),
    ('braces', 'Braces', '', 'Sometimes miracles happen suddenly, but dental braces work wonders gradually.'),
]

def clean(s):
    s = s.replace('‍', '').replace('Nova Dental', 'Vela Dental')
    s = re.sub(r'\s+', ' ', s).strip()
    return s.strip('“”"').strip()

def stars(alt):
    return 4.5 if alt.startswith('4.5') else 5

raw = json.load(open(SRC, encoding='utf-8'))
out = []
for i, (slug, word, serif, desc) in enumerate(CARDS, 1):
    r = raw[slug]
    name = r['title'][0]
    about = clean(r['about'][0])
    st = clean(r['stagesTitle'][0]).replace('Stages of your ', '')
    quotes = [{'text': clean(q), 'name': PATIENTS[n], 'avatar': AVATAR[PATIENTS[n]], 'stars': stars(a)} for q, n, _cap, a in r['quotes']]
    out.append({
        'slug': slug, 'num': f'({i:02d})', 'name': name, 'cardWord': word, 'cardSerif': serif, 'cardDesc': desc,
        'tagline': clean(r['sub'][0]),
        'about': about,
        'notes': [clean(t) for t in r['items']],
        'noteTops': [c.split()[-1] if c.split()[-1].startswith('top-') else '' for c in r['itemClasses']],
        'stagesSerif': st,
        'stages': [{'title': clean(t), 'text': clean(x)} for t, x in r['stages']],
        'quotes': quotes,
    })
json.dump(out, open(OUT, 'w', encoding='utf-8'), indent=2, ensure_ascii=False)
print('wrote', OUT, len(out))
