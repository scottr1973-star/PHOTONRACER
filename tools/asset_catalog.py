"""Search all image candidates including the artwork still inside local delivery ZIPs.
Run from the game root. No image decoding or extraction, no runtime downloads.
"""
import argparse
import csv
from pathlib import Path
import re
import sys
from zipfile import ZipFile, BadZipFile

VISUAL = {'.png','.jpg','.jpeg','.webp','.gif','.svg','.avif','.ktx2'}
MATERIALS = set('steel metallic aluminum aluminium iron brass rust concrete tile carpet wood timber glass leather rubber fabric chrome asphalt gravel painted plastic paint galvanized diamond ceramic stainless oak marble plaster brick metal'.split())
STATES = set('mask masks on off active pressed press shadow light overlay granted denied clear idle closed open base lit status weathered clean diffuse roughness normal metalness alpha display'.split())
ALIASES = {'lift':'elevator','cabin':'elevator','badge':'keycard','fan':'ventilation','fingerprint':'biometric','ups':'power','sofa':'seating','keyboard':'workstation','stairs':'stairwell'}
def describe(name,source,size):
    path=Path(name)
    if path.suffix.lower() not in VISUAL:return
    parts=path.parts
    index=next((i+1 for i,k in enumerate(parts) if k.lower()=='images'),0)
    tags=set(re.findall('[a-z]+', '/'.join(parts[index:]).lower()))
    tags.update(v for k,v in ALIASES.items() if k in tags)
    category=parts[index] if len(parts)>index+1 else 'root'
    return (category,' '.join(sorted(tags-MATERIALS-STATES)),' '.join(sorted(tags&MATERIALS)),
            ' '.join(sorted(tags&STATES)),source,name,str(size))

def inventory():
    for p in sorted(Path('images').rglob('*')):
        if p.is_file():yield describe(p.as_posix(),'folder',p.stat().st_size)
    for p in sorted(Path('.').glob('*.zip')):
        try:
            with ZipFile(p) as archive:
                for member in archive.infolist():
                    if not member.is_dir():yield describe(member.filename,p.name,member.file_size)
        except BadZipFile:print('Unreadable archive',p,file=sys.stderr)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('terms',nargs='*')
    parser.add_argument('--csv',type=Path)
    args=parser.parse_args()
    rows=[r for r in inventory() if r and all(q.lower() in ' '.join(r).lower() for q in args.terms)]
    if args.csv:
        with args.csv.open('w',encoding='utf8',newline='') as f:
            writer=csv.writer(f)
            writer.writerow(('category','object keywords','material','state','source','path','bytes'))
            writer.writerows(rows)
    else:
        for row in rows:print(row[4],row[5],sep=' / ')
    print(len(rows),'candidates (including alternate versions)',file=sys.stderr)
