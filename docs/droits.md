# Licence et provenance

Le projet a été livré sous [licence privée de préversion](../LICENSE). Le choix proposé vise à réserver la diffusion avant validation des droits. Cette licence permet l’essai à titre personnel et le travail des collaborateurs autorisés. Le projet npm porte les indicateurs `private` et `UNLICENSED` pour empêcher une publication involontaire sur le registre et signaler l’absence de licence libre du code propre au jeu.

Il s’agit d’une proposition de travail, sans dépôt de marque, audit juridique ni attribution de propriété à une société supposée. Avant commercialisation, préciser le nom du titulaire et les droits de chaque intervenant. Faire valider la licence, les contrats et la disponibilité du nom sur les territoires visés. Pour le contexte camerounais, voir la [loi n° 2000/011 dans WIPO Lex](https://www.wipo.int/wipolex/fr/legislation/details/836).

| Élément | Origine et condition |
| --- | --- |
| Logique, interface, personnages, illustration et quartier | Conçus pour le projet avec assistance de génération de code. Géométries construites dans Blender par les scripts du projet. Les images et extraits de référence ne sont pas distribués. La licence privée porte sur les éléments protégés dans la mesure des droits effectivement détenus. |
| Couvertures et portraits | La couverture 3D de la version précédente reste dans les archives artistiques. Pour le rendu animé actuel, une illustration assistée par génération d’image a été réalisée à partir du duel de ces personnages. Les huit dessins vectoriels sont définis en code dans [portraits.ts](../src/portraits.ts). Sources et méthode dans [le guide](revision-03.md). |
| Touches clavier et manettes | Tracés SVG originaux de formes géométriques, libellés des touches et repères des manettes compatibles. Aucun fichier graphique propriétaire importé. |
| Vercel Web Analytics | Client JavaScript de @vercel/analytics, licence [MIT](../public/licenses/Vercel-Analytics.txt). Le chargement du service est limité au domaine de production. |
| Moteur PlayCanvas | Version verrouillée dans package-lock.json, licence [MIT](../public/licenses/PlayCanvas.txt), notice conservée dans les deux éditions. |
| Anton, Barlow et Barlow Condensed | Paquets Fontsource, SIL Open Font License 1.1. Notices [Anton](../public/licenses/anton.txt), [Barlow](../public/licenses/barlow.txt) et [Barlow Condensed](../public/licenses/barlow-condensed.txt). |
| Voix synthétiques | Générées via ElevenLabs avec Abi, Tchala et Steve. Les profils de la bibliothèque appartiennent à des tiers. Aucun modèle vocal n’est distribué. Voir [l’inventaire](voix.md). |
| Sons du terrain | Synthèse locale de bruit, oscillateurs et enveloppes dans le code du jeu. |
| Code QR du lanceur local | Paquet npm qrcode 1.5.4, licence MIT. Le lanceur utilise la dépendance installée sur le Mac. Le code de cette bibliothèque ne fait pas partie du jeu autonome. |
| Blender, FFmpeg, TypeScript et Vite | Outils de création et de compilation utilisés localement. Les exécutables de ces outils ne sont pas incorporés au jeu autonome. |

**Point à confirmer avant diffusion**. Les crédits disponibles ne suffisent pas à établir la nature de l’abonnement au moment des quatre prises. Vérifier sur le compte les conditions de génération et l’attribution requise. Conserver les preuves séparément du code. Se référer à [l’aide officielle sur les usages commerciaux](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform) et aux [conditions du service](https://elevenlabs.io/terms-of-use). Si les conditions ne couvrent pas l’usage prévu, remplacer les prises avant publication. Le crédit de production est « Voix de synthèse réalisées avec ElevenLabs ».
