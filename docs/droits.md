# Licence et provenance

Le dépôt est public. La [licence de consultation et d’usage personnel](../LICENSE) autorise l’étude, la compilation, le jeu et les adaptations privées à titre personnel et non commercial. Republier le jeu, en héberger une copie publique ou redistribuer ses éléments protégés, même gratuitement ou après modification, demande un accord écrit préalable. Pour une autorisation, contacter [LN](https://lndev.me/).

**Portée de la restriction.** La [définition de l’Open Source Initiative](https://opensource.org/osd) exige la libre redistribution. Petit Goal est donc un projet propriétaire à code consultable. Les [conditions de GitHub, section D.5](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#5-license-grant-to-other-users) permettent de consulter le dépôt public et de créer un fork sur la plateforme. La licence conserve ces droits ainsi que ceux prévus par la loi et les licences tierces. Elle fixe des conditions d’usage sans bloquer techniquement la copie.

La copie [intégrée à la distribution](../public/licenses/Petit-Goal.txt) est contrôlée par [un test](../tests/publication.test.mjs). Le champ npm `private` évite une publication accidentelle sur le registre. Le champ `license` renvoie au texte de référence à la racine du dépôt.

Il s’agit d’une proposition de travail, sans dépôt de marque, audit juridique ni attribution de propriété à une société supposée. Avant commercialisation, préciser le nom du titulaire et les droits de chaque intervenant. Faire valider la licence, les contrats et la disponibilité du nom sur les territoires visés. Pour le contexte camerounais, voir la [loi n° 2000/011 dans WIPO Lex](https://www.wipo.int/wipolex/fr/legislation/details/836).

| Élément | Origine et condition |
| --- | --- |
| Logique, interface, personnages, illustration et quartier | Conçus pour le projet avec assistance de génération de code. Géométries construites dans Blender par les scripts du projet. Les images et extraits de référence ne sont pas distribués. La licence de Petit Goal porte sur les éléments protégés dans la mesure des droits effectivement détenus. |
| Couvertures et portraits | La couverture 3D de la version précédente reste dans les archives artistiques. Pour le rendu animé actuel, une illustration assistée par génération d’image a été réalisée à partir du duel de ces personnages. Les huit dessins vectoriels sont définis en code dans [portraits.ts](../src/portraits.ts). Sources et méthode dans [le guide](revision-03.md). |
| Pause sous le manguier | Aïcha et Loïc sont issus de [l’illustration originale du duel](../art/duel-anime.png). Deux compositions assistées par ImageGen, de [jour](../public/illustrations/pause-jour.webp) et de [nuit](../public/illustrations/pause-nuit.webp), accompagnent l’enseigne dessinée en SVG. |
| Touches clavier et manettes | Tracés SVG originaux de formes géométriques, libellés des touches et repères des manettes compatibles. Aucun fichier graphique propriétaire importé. |
| Vercel Web Analytics | Client JavaScript de @vercel/analytics, licence [MIT](../public/licenses/Vercel-Analytics.txt). Le chargement du service est limité au domaine de production. |
| Moteur PlayCanvas | Version verrouillée dans package-lock.json, licence [MIT](../public/licenses/PlayCanvas.txt), notice conservée dans les deux éditions. |
| Anton, Barlow et Barlow Condensed | Paquets Fontsource, SIL Open Font License 1.1. Notices [Anton](../public/licenses/anton.txt), [Barlow](../public/licenses/barlow.txt) et [Barlow Condensed](../public/licenses/barlow-condensed.txt). |
| Kalam et Permanent Marker | Polices locales distribuées par Fontsource. [Kalam](../public/licenses/kalam.txt) sous SIL Open Font License 1.1 et [Permanent Marker](../public/licenses/permanent-marker.txt) sous Apache 2.0. |
| Voix synthétiques | Générées via ElevenLabs avec Abi, Tchala et Steve. Les profils de la bibliothèque appartiennent à des tiers. Aucun modèle vocal n’est distribué. Voir [l’inventaire](voix.md). |
| Sons du terrain | Synthèse locale de bruit, oscillateurs et enveloppes dans le code du jeu. |
| Code QR du lanceur local | Paquet npm qrcode 1.5.4, licence MIT. Le lanceur utilise la dépendance installée sur le Mac. Le code de cette bibliothèque ne fait pas partie du jeu autonome. |
| Blender, FFmpeg, TypeScript et Vite | Outils de création et de compilation utilisés localement. Les exécutables de ces outils ne sont pas incorporés au jeu autonome. |

**Justificatifs des voix déjà en ligne.** Les crédits disponibles ne suffisent pas à établir la nature de l’abonnement au moment des quatre prises. Vérifier sur le compte les conditions de génération et l’attribution requise. Conserver les preuves séparément du code. Se référer à [l’aide officielle sur les usages commerciaux](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform) et aux [conditions du service](https://elevenlabs.io/terms-of-use). Si les conditions ne couvrent pas l’usage prévu, retirer ou remplacer les prises concernées. Le crédit de production est « Voix de synthèse réalisées avec ElevenLabs ».
