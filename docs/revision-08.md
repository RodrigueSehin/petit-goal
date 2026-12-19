# Petit Goal 0.8.0 · Des tenues qui se portent vraiment

18 décembre 2026 · Développé par [LN](https://lndev.me/) · [Jouer](https://petitgoal.lndev.me/) · [Comparaisons](renders/README.md) · [Relecture indépendante](relecture.md)

Le match de départ reste **La Santé**, trois joueurs de champ et un gardien de chaque côté. À la touche, un enfant renvoie la balle au joueur qui lui fait face. Une fois la balle en main, ce joueur se retourne. Vise un partenaire et utilise **Passe** ou **Tir**. En possession, **Changer** sert aussi à esquiver. Les tirs au but départagent les nuls au chrono. Les tacles ne déclenchent plus de sanction.

## Les quinze étapes

La colonne « Fait » exige toutes les validations de l’étape. « Non fait » signale une validation ou une livraison manquante, même quand le code est disponible. Chaque ligne donne le nombre de tests réussis après compilation et campagne de 180 matchs. Les versions des deux premières lignes ignorent encore un ancien test du relais WebSocket supprimé à la troisième étape. Aucun test ignoré ensuite.

| Lot | Travail | Verdict | Tests | Résultat ou limite |
|---|---|---|---:|---|
| 01 | [Point de départ](renders/README.md) | Fait | 327 | 272 captures de la version `f9f7603`, en 1 920 × 1 080 et 390 × 844. |
| 02 | [Tacles, esquives et touches](regles08.md) | Fait | 306 | 500 tacles, 180 touches et 48 historiques déterministes avec et sans tacles. |
| 03 | [Jeu à deux](reseau.md) | Non fait | 307 | Liste, code de six caractères, QR et choix de club testés dans deux contextes Chromium. Service partagé en production et essais sur deux vrais appareils à confirmer. |
| 04 | [Corps et nuque](tenues.md#modèle-et-fabrication) | Fait | 308 | 800 rotations réparties sur huit squelettes. Aucune arête ouverte sur le raccord. |
| 05 | [Maillot, short et chaussettes](tenues.md#coupe) | Fait | 310 | Maillages distincts, épaisseur de 5 mm, coutures, plis et deux niveaux de détail. [Source Blender](../art/motion.blend). |
| 06 | [Tissu en mouvement](tenues.md#mouvement) | Non fait | 312 | 22 ressorts, quatre corrections de pose et [film](renders/tenues/apres/tenues.webm). Zéro intersection sur 324 poses échantillonnées. Le match intégral et le budget sur Android restent à vérifier. |
| 07 | [Numéros et gardiens](tenues.md#marquage-et-gardiens) | Fait | 315 | 110 confrontations, 660 paires de couleurs, dos et cuisse, gants et poignets. Le numéro sur le tissu passe de 8 à 15 px sur la vue de test. |
| 08 | [Pieds et ombres](appuis.md) | Fait | 317 | 960 contrôles au repos ou au lancer et 1 848 appuis en mouvement dans la tolérance du test. |
| 09 | [Visages et coiffures](tenues.md#visage-et-cheveux) | Fait | 318 | 44 implantations, 5 280 poses de cheveux, profils et [clignements](renders/visages/apres/visages.webm). |
| 10 | [Public et ramasseurs](public.md) | Non fait | 326 | Douze portraits par lieu, dix [films de remise](renders/ramasseurs) et dix [films du public](renders/public). Budget CPU mesuré sur Mac. Coût GPU mobile inconnu. |
| 11 | [Dix décors](stades/README.md) | Fait | 332 | Six cadrages par ville. Les dix lieux atteignent le minimum de 4 sur 5 par critère après corrections. |
| 12 | [Sons et tribunes](sons.md) | Non fait | 338 | 50 matchs sonores simulés et 150 textes. Réactions synthétiques locales intégrées. Les enregistrements régionaux ElevenLabs manquent. |
| 13 | [Fresque de chargement](renders/chargement/apres/chargement.webm) | Fait | 340 | 58 220 octets avec les deux polices. Mouvement réduit testé. Aucun portrait en attente de modèle. |
| 14 | [Vérification visuelle](relecture.md) | Fait | 340 | 272 planches comparatives et 23 vidéos de cinq secondes. Les huit [critères en pixels](mesures-pixels.md) passent. |
| 15 | [Livraison](guide/README.md#entrer-sur-le-terrain) | Non fait | 340 | Code, site, fichier autonome et procédure de reprise préparés. La recette sur matériel réel reste ouverte. |

## Ce que les mesures démontrent

- **Duels.** 104 interceptions sur 104 situations latérales du jeu d’essai. Le dos protège le ballon dans 68 cas sur 68. Les 120 esquives dans la fenêtre réussissent. Les 60 commandes hors fenêtre servent de témoins. Ce sont des situations construites pour isoler le contact.
- **Touches.** 180 passes courtes sur 180 à moins de 1,5 m du destinataire. Écart vertical maximal de 1,56 mm aux appuis. Sur les 180 scénarios de sortie, la remise atteint au plus 2,359 s, ou 0,342 s en l’accélérant. Touche automatique comprise, le maximum est de 5,975 s.
- **Coupe et mouvement.** L’ourlet parcourt 11,33 cm dans la séquence de mesure, la manche 3,28 cm et le short 4,65 cm. À l'arrêt, dépassement de 7,87 cm et stabilisation en 0,417 s. Le test de surfaces couvre 300 poses à cinq allures et une pose de chacun de 24 matchs. Les coiffures conservent au moins 49 mm de garde sur les rotations essayées.
- **Lecture.** L’intersection des silhouettes occupe 5 571 pixels sur une union de 6 544, soit 0,8513 pour un maximum de 0,90. Le dossard sur le maillot mesure 15 px pour 14 attendus. Le rappel d'interface mesure séparément 19 px. Les six doublures visibles vont de 823 à 8 761 pixels, sur quatre gros plans, pour un minimum de 50 chacune.
- **Couleurs.** Sur les paires testées, minimum de 30,39 en ΔE 2000, rapport de luminance minimal de 1,505 et minimum de 12,19 après simulation de deutéranopie. La vue large et les changements d’angle réduisent la taille apparente des numéros.
- **Coût.** Sur Mac M5, le [solveur et les matrices](bench-cloth.md) des huit joueurs restent sous 0,266 ms au 95ᵉ percentile sur les trois essais. La déformation de contrôle effectuée entièrement sur CPU dépasse 1,5 ms sur deux essais en détail proche. Le jeu confie cette déformation au GPU. Pour le public, 720 images sur périphérique nul donnent 0,228 ms en moyenne et 0,315 ms au 95ᵉ percentile sur le dernier essai. Ces mesures excluent la présentation de l’image à l’écran.
- **Chargement.** Dernier essai du composant isolé en Chromium local, 28, 12 et 16 ms jusqu’au premier dessin. Le temps du navigateur pour ouvrir le jeu entier comprend également la lecture des assets, la compilation et la création de la scène. Vite avertit que le module principal minifié dépasse 2 500 ko. Le document autonome pèse 10 746 423 octets.

## Procédure de contrôle

Avec Node 22.22.2, Chromium et FFmpeg VP9, se placer à la racine du dépôt. Les tests de navigateur locaux nécessitent une autorisation d’ouverture de ports de boucle locale.

```sh
npm ci
npx playwright-core install chromium
PETIT_GOAL_SOAK=1 npm test
npm run silhouettes
npm run bench-cloth
npm run renders
npm run planches
npm run voices -- --dry-run
npm run portable
```

Le [guide des prises de vues](renders/README.md) explique comment refaire l’avant. Les [décisions](decisions.md) décrivent les changements de règles et les compromis. Les images, sources Blender, références et vidéos de contrôle ne sont pas incorporées au site construit.

## Ce qui reste à valider

1. **Invitations sur le site.** La fonction [api/duo.js](../api/duo.js) attend une base Upstash partagée. Si le service est absent, relier la base à la production Vercel et redéployer avec les deux variables serveur indiquées dans le [guide réseau](reseau.md#hébergement). L’adaptateur en mémoire ne sert qu’aux essais locaux.
2. **Voix.** Le générateur lit `ELEVENLABS_API_KEY` dans l’environnement ou dans `.env.local`. Avec une clé disposant des droits requis, lancer `npm run voices`, écouter les prises dans les dix lieux, vérifier les langues puis reconstruire. Le plafond du projet reste 2 000 crédits dont 400 historiques. La simulation réserve au plus 1 307 crédits sur les 1 600 disponibles. Cette version n’en consomme aucun. Voir le [registre](sons.md#journal).
3. **Appareils.** Remplir la [grille réseau](reseau.md#grille-de-validation-réelle) sur Mac, PC, iOS et Android, tester Safari et Firefox, deux manettes, le QR physique, la perte de réseau et la revanche. Mesurer au moins 120 secondes à huit joueurs sur Android milieu de gamme, avec public, pour contrôler les 60 images par seconde et le coût réel du tissu et des tribunes.
4. **Surfaces.** Pour dépasser l’échantillonnage actuel, contrôler chaque pose des matchs complets, y compris les cinématiques, puis revoir les éventuelles intersections en gros plan.
