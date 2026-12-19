# Le quartier s’allume · bande-son

Depuis la racine du jeu, lancer `node --experimental-strip-types brand/video/audio/mixage.mjs` avec Node 22.22 et FFmpeg. Le rendu stéréo dure 29 s, soit 1 392 000 échantillons par canal à 48 kHz.

## Mesures FFmpeg

Valeurs d’entrée du filtre `loudnorm=I=-14:TP=-1:LRA=11:print_format=json`. Le test AAC réencode le WAV à 256 kbit/s et mesure le signal décodé. Les MP4 finaux font l’objet d’une mesure distincte.

| Piste | LUFS intégrés | Crête vraie (dBTP) | LRA (LU) |
|---|---:|---:|---:|
| Master WAV 24 bits | −14,00 | −2,21 | 2,80 |
| Essai AAC | −14,05 | −1,97 | 2,70 |
| Tribunes isolées après mixage | −14,75 | −3,31 | 4,10 |

## Écart entre les pistes

Énergie moyenne stéréo pondérée K sur toute la durée de chaque plan d’action, sans porte, après application du gain commun du limiteur. Les colonnes indiquent le niveau de chaque piste et leur différence.

| Plan | Effets et public (dB) | Musique (dB) | Écart (dB) |
|---|---:|---:|---:|
| elan | −13,63 | −22,62 | 8,99 |
| match | −16,03 | −25,02 | 8,99 |
| volee | −14,09 | −23,08 | 8,99 |
| geste | −14,93 | −23,93 | 9,00 |
| tacle | −14,59 | −23,58 | 8,99 |
| triangle | −13,37 | −22,37 | 8,99 |
| tonnerre | −13,17 | −22,16 | 8,99 |
| thierry | −14,63 | −23,63 | 9,00 |
| peno | −13,70 | −22,69 | 8,99 |
| douala | −15,11 | −24,11 | 9,00 |
| paris | −14,81 | −23,81 | 9,00 |
| rio | −14,51 | −23,51 | 9,00 |
| ambre | −13,96 | −22,95 | 8,99 |
| soir | −13,03 | −22,03 | 9,00 |

L’orchestre se tait de 21,8 à 23,5 s. Après le claquement du filet, seul le souffle passe de 22,32 à 22,80 s, soit un temps à 125 BPM. Les trois impacts précèdent la reprise sur BUT ! à 23,5 s. L’accord final en mi et les quatre notes du stade accompagnent le logo et l’adresse du jeu.

Le niveau RMS du souffle est de −31,01 dBFS, celui des impacts de −14,50 dBFS et celui de la carte de −14,05 dBFS. Mesure sur chaque segment entier du mixage stéréo, sans pondération.

Les rapports 1, 1,25, 1,5 et 2 sont ceux de `Sound.jingle` sur la fondamentale de Biyem-Assi à 330 Hz. La basse, les cordes, les percussions, les cuivres, les traits et les volets sont synthétisés localement. La pulsation varie de 120 à 126,32 BPM pour accompagner les coupes. La mélodie ponctue les choix du menu, silencieux dans le jeu.

Le terrain reprend `src/sound.ts`, les signaux du catalogue des spéciales et les bruits de circulation. Les seules voix sont les chœurs et prises du jeu dans les plans de Douala, Paris, Rio et du soir à Biyem-Assi. Aucune banque de sons ni musique extérieure.
