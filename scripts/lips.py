"""Aligne les poses de lèvres sur les MP3 déjà coupés du jeu, sans service distant.

Depuis la racine, lancer python3 scripts/lips.py après une retouche du montage.
Les repères sont transcrits à la main en ms. Un nouveau texte ou une nouvelle
prise exigent un recalage de la ligne concernée. FFmpeg fournit uniquement le PCM.
"""
from array import array
from pathlib import Path
import json
import math
import subprocess

ROOT = Path(__file__).resolve().parents[1]
# Un phonème visuel au centre de chaque syllabe. Les entrées en minuscules
# sont des fermetures conservées même si la piste a un léger bruit de fond.
KEYS = dict(a="aa",e="E",i="I",o="O",u="U",d="DD",s="SS",c="CH",f="FF",p="PP",x="sil")
TAKES = {
    "attention": "110a 180d 240a 370s 555o",
    "bien": "35p 155e 305c 420e 565s 670a",
    "but": "63d 121e 245d 281p 338u 447d",
    "dedans": "115s 175e 228d 273e 330d 403a",
    "depart": "24p 97e 182d 267i 317d 426o 625x 768s 850e 916p 992a 1116d 1251i",
    "derriere": "101d 186e 325i 419e 513a",
    "deux": "112d 204e 318s 385e 529o 643x 759o 890s 1037o",
    "donne": "62c 145e 246s 316i 384d 481a 633x 704d 834o 976d",
    "fini": "90s 185e 306f 397i 501d 570i",
    "frappe": "117d 203e 332f 467a 574p",
    "gagne": "132o 242a 334d 406a 518e",
    "ici": "87i 220s 375i",
    "pont": "121a 279x 396d 450e 533p 586e 655d 732i 795p 886o",
    "poteau": "128a 211d 246e 327p 397o 492d 573o",
    "presse": "67a 140d 225e 421x 764o 866p 1010e 1169s",
    "repart": "113o 229e 327p 446a",
    "sante": "75d 119a 202s 299a 409d 506e",
    "tire": "61f 145a 233s 311i 428d 514i",
    "tourne": "89f 178e 259d 336u 429d 539e 664d 800a",
    "vas": "79i 179a 289p 359e 471s 599o 691d 753f 855a 943s 1051i",
}

def bake(name, labels):
    path = ROOT / 'public' / 'voices' / (name+'.mp3')
    pcm = array("h",subprocess.check_output(["ffmpeg","-v","error","-i",str(path),"-ac","1","-ar","8000","-f","s16le","-"]))
    def energy(ms):
        center = ms*8
        return math.sqrt(sum(v*v for v in pcm[max(0,center-160):center+160]))
    peak = max(energy(t) for t in range(0,len(pcm)//8,10))
    if not peak:
        raise ValueError(name + ' est silencieux')
    track = [[0, 'sil',100]]
    for label in labels.split():
        ms, key = int(label[:-1]),label[-1]
        # L'attaque de la voyelle dérive au plus de 20 ms. Les consonnes
        # bilabiales gardent au contraire un plateau fermé pendant 40 ms.
        if key in 'aeiou':
            ms = max(range(ms-20,ms+21,5),key=energy)
        strength = round(60 + 40*math.sqrt(energy(ms)/peak))
        if key=='p':
            track.extend([[ms-20,'PP',100],[ms+20,'PP',100]])
        else:
            track.append([ms,KEYS[key],min(100,strength) if key in 'aeiou' else 100])
    end = max(t for t in range(0,len(pcm)//8,10) if energy(t) > .055*peak)
    track.append([min(len(pcm)//8,max(end+48,track[-1][0]+45)), 'sil',100])
    if any(a[0] >= b[0] for a,b in zip(track,track[1:])):
        raise ValueError('Repères dans le désordre pour '+name)
    return track

header = """// Produit par python3 scripts/lips.py à partir de public/voices.
export type LipKey=[number,'aa'|'E'|'I'|'O'|'U'|'DD'|'SS'|'CH'|'FF'|'PP'|'sil',number]
export const lipTracks = {
"""
records = ''.join('  '+name+':'+json.dumps(bake(name,labels),separators=(',',':'))+',\n' for name,labels in TAKES.items())
(ROOT / 'src' / 'lipTracks.ts').write_text(header+records+'} satisfies Record<string,LipKey[]>\n')
