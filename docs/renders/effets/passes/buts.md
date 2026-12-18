# Passes de la famille « buts » : buts, célébrations et tribune

Journal des passes jugées sur images. Les images de travail viennent du [banc](../README.md), en 960 × 540, depuis une copie isolée du dépôt (dernier commit des autres familles + fichiers de travail de celle-ci) tant que les cinq familles s'écrivent en même temps. Les décisions d'art et de code que la mission laissait ouvertes sont à la fin.

## Passe 1 · poser les effets

Regardé : `but-ordinaire`, `but-speciale`, `but-combo-equipe` et le nouveau moment `but-decisif`, six instants chacun (`goal+0.08`, `+0.17`, `+0.3`, `+1.0`, `+1.8`, `+2.6`), de nuit à Biyem-Assi et Douala, de jour à Kribi et Londres ; plus quatre séries intermédiaires pendant le réglage.

Posé dans `src/vfx/familles/buts*.ts` : éclatement en quatre paliers, fête (confettis, serpentins, étoiles, marques, glissade), tribune par stade, force du tir dans le filet, variante de célébration partagée. L'ancien calque 2D (`src/vfx/calque/buts.ts`) est vide.

Défauts vus et corrigés pendant la passe :

- **Anneaux flous.** Premier jet : un grand anneau `ANNEAU` de 3,5 m dans le plan du but. Étiré cinq fois, il devient un beignet flou qui écrase l'image. Remplacé par un anneau épais court (0,9 → 2 m, 0,16 s) et une couronne de dix arcs `ONDE` de 66 cm qui s'écartent : net à toute taille.
- **Éclair absent.** Le cœur additif de 2,6 m dépassait le plafond de surface additive (20 % de l'écran) et le moteur l'écartait. Ramené à 1,35 m (0,9 m en Économie).
- **Gerbe invisible.** Les éclats partaient droit vers le fond, cachés par l'étoile puis trop petits. Ils partent maintenant en couronne dans le plan du but, poussés vers l'arrière, deux fois plus gros.
- **Ballon mordu en lucarne.** Sur le filet même, l'onde passait devant le ballon quand la poche l'emmène 50 cm plus profond et que la caméra est de biais (essai `rien de l’éclatement…`). Toutes les pièces naissent maintenant à 95 cm derrière le ballon le long du rayon caméra → ballon, et s'ouvrent dans le plan du but : aucune n'est plus près du terrain que lui.
- **Confettis trop petits et trop rares.** 15 à 24 cm répartis sur 13 m : dix pixels, comme l'ancien calque. Passés à 24–38 cm, dans un volume qui suit le champ de la caméra de célébration, avec une première volée à mi-hauteur à l'ouverture du plan.
- **Marques devant les visages.** Les motifs du club et les étoiles de signature montaient devant les partenaires. Ils sont derrière le groupe : étoiles en arc bas à 1,3 m, motifs en arche à 3 m et au-dessus des têtes.
- **Paliers confus.** Trois couronnes d'arcs de la même teinte pour un combo d'équipe : une masse verte. Chaque palier ajoute maintenant une pièce d'une autre forme (rayons, motifs, étoiles à cinq branches) et une seule couronne de plus.
- **Allocations.** Émettre à chaque image pendant trois secondes laissait 1 à 2 Ko par image (nombres emballés par V8 tant que le code est interprété) et faisait échouer l'essai du cœur sur deux minutes de match. La famille n'émet plus que trois fois par but, avec des retards : au but (tribune, éclatement en attente du contact), à 0,74 s et à 1,6 s. Entre-temps elle compte, sans rien allouer.

Reste pour la passe 2 : l'étoile et l'éclair durent 0,1 s de trop à cause de l'arrêt sur image, les bouffées de la glissade sont plus grosses que le buste du buteur, rien n'a été regardé en vue de dessus (réactions de tribune à un arrêt, un montant, un combo), ni dans les dix stades, ni en 390 × 844.
