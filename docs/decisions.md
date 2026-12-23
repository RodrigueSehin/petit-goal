# Décisions de Petit Goal · 0.8 et 0.9

Les [quinze étapes](revision-08.md) et les [avis sur les rendus](relecture.md) rassemblent les résultats du 18 décembre 2026. Les chapitres des versions précédentes décrivent les règles à leur date.

## Sur le terrain

Le dernier cahier des charges retire les sanctions sur tacle, y compris les penalties de match. Les séances après un nul au chrono restent disponibles. La [protection du ballon](regles08.md) dépend de la trajectoire du pied. Le changement de joueur sert aussi à l'esquive et accélère la récupération de balle hors terrain. Ces gestes réutilisent les boutons présents sur téléphone.

## Invitations

L'invitation courte remplace les programmes de relais à lancer sur un ordinateur. Le serveur conserve temporairement les descriptions de connexion. Le match se joue sur les appareils et l'hôte garde l'autorité sur la simulation. La découverte des parties compare l'adresse de sortie, ce qui ne garantit pas un réseau local commun. Un VPN ou un Wi-Fi isolé peut gêner la connexion. [Mise en service et limites](reseau.md).

## De la sculpture à la tenue

Blender transfère les poids et conserve une source éditable. Le [patron](tenues.md), ses doublures et ses ressorts sont partagés entre les huit personnages. La déformation suit l'animation, même pendant un ralenti. Le solveur de rendu reste indépendant du résultat des matchs. La [mesure en portrait](mesures-pixels.md) sépare l'impression du rappel d'interface. La vue large reste disponible.

## Quartiers et ambiance

Chaque [terrain](stades/README.md) construit sa géométrie au changement de lieu. Les [spectateurs](public.md) utilisent des lots d'instances animées et trois niveaux de détail. Le son reste coupé au départ. Les textes et les appels viennent désormais des tribunes. Le [générateur facultatif](sons.md) prépare les fichiers hors du navigateur pour ne divulguer aucune clé et ne déclencher aucune dépense en jouant.

---

# Décisions de la version 0.7.0

**18 décembre 2026.** La version 0.6.0 est intégrée sur `main` au commit `8617ee8`. Les nouvelles règles se trouvent dans `src/shootout/`, les gestes dans `src/specials/` et les écrans de fin dans `src/ui/`. Le calcul du match reste à 120 Hz. On conserve le squelette, le solveur des bras et des appuis, les visages, les stades et le transport à deux de la 0.6.0. Les travaux de capture et les essais sur téléphone restent ouverts dans [le bilan précédent](revision-06.md).

## Choix du 18 décembre 2026

- **Effectif.** Trois joueurs de champ par équipe dans tous les modes. Les deux grandes cages ajoutent chacune un gardien pour préserver trois solutions de champ. Sur petit terrain, le troisième joueur garde la cage uniquement pendant un penalty sur faute.
- **Accueil.** Le bouton Jouer et une nouvelle configuration lancent La Santé. La migration `pg.settings.v2` ne touche qu’à l’ancienne règle par défaut pour préserver le niveau et les préférences. Les autres modes restent accessibles.
- **Fin.** Les 504 pas de la présentation couvrent le sifflet, le nul et le tirage. Le délai total de 4,2 s permet de garder le dernier plan du jeu et de présenter l’ordre modifiable. La première séance est montrée intégralement par session pour expliquer la transition.
- **Mérite.** Les buts valent 3 points, les passes décisives 2, chaque récupération ou arrêt 1 et un rouge −2. Un gardien à deux arrêts en séance passe devant les joueurs de champ pour récompenser son rôle décisif. La [feuille de match](fin-match.md) précise les égalités et les six faits retenus.
- **Ordre et durée.** Le premier camp est tiré avec la graine du match. Un indice stable, tiré du prénom, classe le sang-froid entre 0,6 et 1 sans consommer de hasard de jeu. Les deux plus calmes occupent les places 1 et 3. Une rotation de quatre inclut le gardien. Trois tentatives de base et dix paires au maximum gardent des matchs courts. L’égalité au plafond est conservée.
- **Précision.** Le cadre de 5,80 m sur 2,60 m et la distance de 7 m justifient une dispersion ajustée. La base vaut 0,068 m et le supplément quadratique atteint 0,355 m. Le tir puissant gagne 3 m/s et double la dispersion. Voir les [séries chiffrées](physique-penalties.md).
- **Gants.** Le duel utilise un rayon de balle de 11 cm pour distinguer les contacts du bout des doigts. Le jeu courant garde 18 cm pour la lisibilité en vue large. Une restitution de 0,42 au gant permet une parade visible. Les montants gardent 0,80. Les deux réglages sont des choix de jeu.
- **Rendu.** Les poses des neuf directions utilisent la chaîne existante des appuis et des bras. La relecture reconstruit la frappe depuis la graine dans un état distinct pour conserver les mêmes scores avec les effets réduits.
- **Deux appareils.** L’hôte arbitre le match. L’autre écran reçoit les décisions et l’état des tentatives. La cible libre reste privée pendant la visée. Les deux votes de revanche évitent de faire quitter le résultat à un joueur encore en train de le lire.
- **Spéciales.** Les noms et les 44 identités de la 0.6.0 sont conservés. Le [catalogue](specials.md) lie chaque geste à la personne pour éviter qu’il change lorsqu’elle change de camp. Les six gestes historiques conservent leurs références. Les deux autres gestes de l’affiche de départ gardent leur frappe hors de leur surface et gagnent une relance dédiée dans celle-ci.
- **Non-régression.** L’option interne `classicPenalties` permet de rejouer les 24 témoins à l’identique. Le moteur courant conserve les 21 journaux sans penalty. Pour les graines 1008, 1011 et 1020, le changement de délai, de tirages et de balistique intervient après la faute. En particulier, 1020 transforme le premier montant en but. Voir les [trois écarts et le test témoin](regression-07.md).

- **Affichage du bilan.** Les tentatives et les arrêts de la séance complètent les statistiques au moment de dessiner la feuille. Une réouverture ne double pas les totaux. En partie individuelle, la sélection reste sur LN, tandis que la liste des tireurs alterne normalement.
- **Deux joueurs.** Le message fiable contient une seule frappe validée au dernier appui, sauf reprise de connexion. La direction libre reste locale. Un octet du paquet existant renseigne la charge d’une spéciale adverse. À deux sur le même écran, les commandes de confirmation sont distinctes au clavier. Deux appuis successifs sont possibles au tactile.
- **Voix.** Le choix local de la langue de l’équipe permet de faire entendre les cris avec le son actif sans appel externe. Aucun nouveau crédit ElevenLabs utilisé. Les prises régionales restent à enregistrer et à valider.
- **Matériel.** Aucun téléphone de référence disponible pendant cette passe. La fréquence est mesurable en jeu via `?mesure=1`, avec conservation du relevé à cinq tentatives. Le [rapport](revision-07.md) sépare ce point des vérifications simulées.
- **Séance directe.** Revanche reprend le raccourci après une arrivée par `?penos=1` pour enchaîner les essais. Le retour à l’accueil permet de lancer un match complet.

# Décisions de la version 0.6.0

## Base de travail

Le point de départ est le commit `21a1fe6` de la 0.5.2. Le document initial visait la 0.4. Le 3 contre 3 compte les joueurs de champ. Le match à grandes cages comporte donc huit joueurs et le petit format en comporte six. Pour la distribution, on garde la licence de consultation et d’usage personnel du dépôt et les notices des dépendances.

## Mouvements

- Les positions continuent de venir de `Match`, à 120 Hz. Les clips sont en place. La caméra et l’animation ont accès au dernier frappeur avec le lecteur `lastKicker`. Les bras et le torse suivent le graphe PlayCanvas, les jambes suivent le solveur de `stride.ts`. On peut ainsi régler les appuis contre le vrai terrain et garder les actions d’origine.
- Aucun FBX Mixamo autorisé n’était fourni. La [procédure d’Adobe](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) demande un compte Adobe. J’ai écrit cinq cycles et un export GLB, qui restent générables localement. Il manque encore les captures, le transfert de clips depuis Blender et la bibliothèque complète des actions. La comparaison de mouvements utilise le même modèle de mesure des deux côtés. Elle isole les appuis, les bras et la sortie de balle.
- Une correction visuelle de courte durée raccorde la chaussure au ballon au départ. Aucun changement de vitesse de la balle ni de fenêtre d’interception. La lecture de la parole part de l’énergie de l’enregistrement et des repères transcrits. Les mèches opaques privilégient la silhouette sur petit écran.
- Le premier fichier Blender reste la source. Le second, `art/motion.blend`, montre les huit armatures et permet d’inspecter les poids. Les changements définitifs doivent rester dans les générateurs, car une reconstruction réécrit les fichiers.

## Arbitrage et sécurité du jeu

- Le seuil historique de faute grave reste prioritaire dans la surface. Le contact ordinaire autorise une courte réaction avant la remise en jeu. Un geste lent sur un joueur déjà au contact ne suffit pas. Le retard se mesure au départ du ballon. La zone de contact est estimée selon l’engagement et la trajectoire. Le jeu ne simule pas le choc sur chaque os.
- Deux jaunes donnent rouge. Retour après 120 secondes de jeu ou après un but encaissé. Il s’agit de la règle maison de Petit Goal. Pour conserver deux joueurs de champ disponibles en coopération, une seconde exclusion simultanée de la même équipe libère la première. Une exclusion ne déborde pas sur une séance de tirs au but.
- Le passage au multijoueur vient après l’arbitrage puis les sols. Les trois états du moteur ont été comparés séparément avec les mêmes 24 graines. Les entrées reçues du second joueur servent au match local. Aucune clé secrète ne doit figurer dans le client.

## Interface

- Les noms de clubs sont remplacés par des surnoms, dont les Mboms du Bloc et les Têtus du Carrefour. Les prénoms et couleurs d’origine sont conservés. La tenue extérieure change si les deux couleurs principales sont proches. En match, on emploie des formes courtes pour laisser la place au score.
- L’aperçu est un rendu ponctuel de la vraie scène sur un canevas de 612 × 306. Il se déclenche après 65 ms de stabilité du choix et montre les grandes ou petites cages selon le mode. La fermeture sans validation ne modifie pas les préférences.
- Le chargement montre le ballon qui rebondit sous les fanions, devant la ligne des toits au coucher du soleil. La barre mesure les octets décodés des trois fichiers 3D. Le court écran de présentation indique la ville, le terrain et la règle du match. Il n’invente pas de nouveaux téléchargements pour les terrains construits en mémoire.
- Les portraits restent disponibles dans la galerie et le panneau des sanctions. Aucune photo de joueur n’apparaît au chargement. Les écrans respectent la préférence de réduction des animations pour la balle et les transitions du menu.

## Jeu à deux en Wi-Fi

- **Accès.** Le nom proposé reprend le prénom du premier joueur du club présélectionné afin de ne demander aucun renseignement personnel. Les six caractères aléatoires excluent 0, O, 1 et I. Le QR ouvre la même page avec le code dans le fragment, effacé après lecture. Les deux choix de clubs passent par le canal de jeu. En coopération, l’invité choisit l’adversaire car les deux personnes jouent dans le même club.
- **Service.** Une [fonction Vercel](../api/duo.js) partage les invitations entre ses instances avec [l’API REST Upstash](https://upstash.com/docs/redis/features/restapi). Une réservation atomique protège la première réponse. La réponse est réservée au créateur par un secret aléatoire de 192 bits. L’offre et la réponse incluent les adresses de connexion WebRTC. Elles sont supprimées dès la mise en relation ou l’annulation par l’hôte et expirent chacune après 120 secondes en cas d’interruption. Les requêtes passent en HTTPS, sans cache, sans journalisation des contenus par le code du jeu. Prévoir les quotas de la base et des fonctions, notamment une interrogation par seconde pour une invitation ouverte. [Activation en production](reseau.md#hébergement).
- **Découverte.** Le service groupe les demandes avec une empreinte HMAC du domaine et de [l’adresse publique observée par Vercel](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for), ou du préfixe IPv6 /64. Ce regroupement peut inclure des inconnus derrière une même sortie publique. Il peut aussi séparer des voisins derrière un VPN ou des sorties différentes. La liste contient au maximum les 24 dernières invitations du groupe. Le service limite chaque groupe à 12 créations et 240 requêtes par minute.
- **Transport.** Le créateur simule le match. Les deux canaux de données WebRTC fonctionnent directement entre appareils. [STUN de Cloudflare](https://developers.cloudflare.com/realtime/turn/#service-address-and-ports) aide à découvrir les adresses utilisables. Aucun relais TURN. Une isolation du Wi-Fi peut empêcher la partie. Le rétablissement automatique attend dix secondes sur le canal existant. Une fermeture définitive de l’onglet exige une nouvelle partie.

## Version 0.9.0

### 0.9 · Étape 1

Départ au commit 3a6cb64, rapport 0.8 livré. Je garde les éléments hors périmètre en l’état, sauf les voix des tribunes demandées séparément par LN. Captures locales déterministes par PlayCanvas, exports WebM muets, poses des actions pilotées par la simulation, gabarits de partage locaux. Le tournage est un outil Vite à part, absent du jeu publié. La campagne reste activée à chaque étape.

### 0.9 · Étape 2

Profondeurs de 0,8 et 0,44 hauteur, bordure spécifique à chaque ville et couloir arrière à 3,52 m. Grillage éloigné de la caméra à Tokyo. Lors d’un penalty, l’enfant se range hors de l’axe sans modifier la simulation. Les durées de remise changent avec les trajets des enfants. Les témoins 080 restent consultables. Dans les 24 matchs par série, 16 journaux ordinaires et 19 sans fente changent, dont un score par série. Les témoins 090 suivent cette évolution.

### 3 · Le gardien humain

La direction prépare le geste et ne déclenche plus un plongeon prématuré. Le décalage devient volontaire avec Maj ou la gâchette. Le tireur IA réagit à ce déplacement visible, jamais au choix secret. Les premiers 150 ms raccourcissent l'extension restante pour respecter le même temps d'arrivée sans téléporter le corps. J'ai gardé les trois sous-pas et la réaction du public du stade. La marge de 18,9 cm au gant et le déploiement en 285 ms donnent 71 % d'arrêts sur une bonne lecture. Les gardiens IA gardent leur propre détente et 18,6 % d'arrêts contre les visées uniformes.

### 4 · La séance

Une horloge d'entrée indépendante de celle du vol permet de remplacer l'attente par un geste de pose et un recul tout en gardant les mesures et les relectures des frappes. L'hôte synchronise les deux clients. En réseau, chaque joueur voit son propre axe. En local sur l'unique écran partagé, j'ai conservé l'axe du tireur et masqué le choix du gardien pour ne pas trahir sa décision. Le filet devient translucide depuis l'arrière. Le plan de la cage et le point de penalty restent visibles.

### 5 · Gestes et défense

J'ai réservé E et P à Geste et Gardien, Y et B pour le second clavier. Le tracé au stick droit se termine au retour au neutre pour distinguer une pichenette d'un demi-cercle. Le même tracé sert en défense à choisir un partenaire. La feinte utilise une fenêtre de 145 ms ouverte uniquement sur une frappe du porteur. Les commandes simples simultanées conservent leur priorité. Les anciennes assertions excluant l'actif sur chaque appui sont remplacées par la règle du meilleur défenseur et le choix directionnel au stick droit. Les gardiens restent exclus de ces deux sélections. Le compte rendu du squelette GLB mesure une distance maximale de 42,92 cm du ballon à la chaussure sur les cinq gestes.

### 0.9 · Étape 5

Les vingt situations auditées passent de 11 à 20 choix attendus. La prise en compte des trajectoires et des intentions manuelles modifie les 48 journaux par rapport à 080 et 20 scores sur 24 dans chaque série. Conservation des témoins historiques et actualisation des témoins de la version. Un premier test à deux navigateurs a dépassé l’attente de 25 s au salon. Les deux passages complets suivants ont abouti sans relever le délai.

### 0.9 · Étape 6

Les voies et les trottoirs de la desserte sont distincts, au sud du terrain. Les rails du nord sont prolongés. Un chemin ne se referme qu’au-delà de ±160 m. Les intervalles indiqués par les plans de quartier sont des minima pour permettre cette sortie. F8 en développement superpose les largeurs et les deux points hors champ. Les oiseaux tournent au lieu de revenir en pleine vue. Le bruit des véhicules suit la circulation.

À 4,5 m/s, deux fois 4,5 m plus la prise de 0,45 s donnent 2,45 s. Maintien du seuil strict, avec comparaison du trajet réel à la remise de l’enfant. La projection est limitée à 720 ms. Le gardien accompagne au pied un ballon bas qui roule encore à plus de 1,5 m/s. Sur 180 matchs, 74 prises directes sur 691. Les témoins sont recalculés puisque les temps et le contrôle changent. Les tests de remise et de jeu à deux restent actifs.

LN a demandé d’utiliser la session ElevenLabs. Les 150 prises du public ont été préparées en 17 lots sur le site et intégrées sans clé. Le registre public ne comporte aucun solde de compte. Total cumulé de 1 968 crédits, dont 7 pour une nouvelle prise en japonais. Aucun envoi pendant un match.

### 7 · Angle et pause

L'ancien angle 1, avec la caméra la plus haute, devient « Vue de dessus ». La vue trois quarts reste 0 et la vue de côté 2. La pente de 47° laisse les appuis visibles. Le cadrage s’élargit selon la profondeur réelle du ballon, des joueurs dirigés et du porteur de la remise. Le stockage distingue un choix explicite d’une ancienne valeur par défaut.

Au passage en pause, un rendu immobile de la dernière pose est nécessaire pour lire le tampon WebGL avant sa libération. Sa copie à mi-résolution reste en fond sous un voile noir à 55 %. Le rendu automatique et le contexte audio sont suspendus. La liste est reconstruite depuis les six ou huit identifiants du match avec leurs portraits, commandes et temps de recharge. La tablette garde les deux panneaux. Les téléphones en portrait ouvrent le menu, avec un onglet pour les joueurs. Les anciennes illustrations sont conservées dans la réserve.
## 0.9 · Référencement et kit de marque

- Une seule adresse canonique et une seule carte française servent les dix terrains. Le menu sélectionne le stade sans modifier l’URL. Les invitations et les outils locaux restent hors du plan de site.
- Les affiches reprennent le lettrage, les éclairs et les couleurs du menu. Le duel devant Chez Mado situe l’action à Biyem-Assi. Un cadrage plus large conserve le ballon dans la zone centrale de YouTube. « Le quartier t’attend ! » devient « Your street. Your game. » pour retrouver le ton d’une invitation en anglais.
- Le générateur sépare la prise de vues locale de la composition du JPEG à chaque build pour que Vercel fonctionne sans Chromium. Le fichier autonome conserve une icône intégrée. Les capsules restent aux dimensions promotionnelles demandées. Les écarts avec les spécifications actuelles des boutiques et des réseaux figurent dans [le guide de partage](seo.md).

### 0.9 · Étape 8

Le test QR a parfois dépassé 25 s lors de campagnes concurrentes. Utilisation du moteur graphique Metal sur macOS pour les deux navigateurs et ajout du mode d’invitation et du côté en cas d’échec. Conservation du seuil d’attente et des trois scénarios.

### 9 · Combos et gardiens

Les touches réservées sont C et O, X et M au deuxième poste. En possession, Changer à la manette se décide au relâchement avant 0,2 s. Dès la deuxième commande, l’appel prend le dessus. Une passe tactile attend le relâchement, un glissement de 25 pixels ou les 300 ms de l’appel. Les deux actions ont une mémoire de 250 ms et le receveur conserve sa consigne jusqu’au contact.

Une interception est une passe adverse coupée. Les tacles, les ballons libres et les parades ne donnent pas ces deux points. Les points du petit combo s’ajoutent à ceux des passes qui aboutissent. Le test de disponibilité compte une première occasion jouable par le camp humain, avec possession au-delà de la médiane. En 180 matchs, 127 remplissent les conditions, tous après 60 % du temps. Les 11 enchaînements donnent 118 à 149 buts sur 300, avec 10,33 points d’écart. Les quatre avantages mesurés vont de 12 à 14,27 points. Les conditions et positions sont détaillées dans [Combos](combos.md).

Cauê attire les tirs proches pendant trois secondes. La course de feinte de Mati reste dans la surface. La conduite libre du gardien volant demeure accessible sans spéciale. Pour les 11 gardiens, le plus grand écart d’arrêts atteint 12,67 points, en valeur absolue. L’écran de célébration suit les trois joueurs de champ, y compris après un but du gardien volant. Le plan distinct des arrêts décisifs en séance reste inchangé.

La cour conserve les sept exercices et propose 27 leçons supplémentaires. Chaque leçon charge son équipe, joue sa démonstration avec le moteur, puis attend le premier geste de l’élève avant de lancer la pratique. Les sélections initiales reviennent à la sortie. La progression se limite aux coches stockées sur cet appareil.

### 0.9 · Étape 9

Les nouveaux enchaînements de l’IA changent les deux séries de 24 journaux historiques, dont respectivement 20 et 21 scores. Le changement de pose observé à la graine 545 vers 101,5° de flexion provoquait 23 traversées du maillot. Activation progressive de l’ourlet existant au-delà de 94°, sans retouche des silhouettes. Les 324 poses du test passent. Lors d’une perte du premier message de sélection en duo, l’hôte peut le renvoyer en réponse au même salut sans réinitialiser le choix local. Le test reproduit cette perte et vérifie l’idempotence.

### 0.9 · Étape 10

Les données publiées pour les sorties et la jauge correspondent au moteur intégré. Les décisions de course et les retours de balle changent la durée des possessions. La série de 180 matchs donne 749 sorties et 127 occasions de combo. Les premiers chiffres des simulations isolées sont conservés uniquement comme historique.

Le protocole de duo passe à 5, car les paquets incluent les nouvelles données de ramassage. Les deux navigateurs doivent charger la même version. Les ourlets du short s’écartent de 0 à 8° si leur distance passe sous 15,5 cm. Cela évite les croisements observés pendant les changements d’appui. Le contrôle supplémentaire a porté sur 6 252 poses, un joueur par extrait. Il ne couvre pas chaque pose de chaque personnage.

Les captures fixes de but reviennent à 1 280 × 720 après la pause et les films à 640 × 360 après la visée. La fiche des commandes a moins d’espace entre les lignes sur grand écran pour que les cinq lignes restent visibles à 1 440 × 900. En match, le public reste prioritaire sur les détails de la rue. Le défilement du guide reste disponible.

Le fichier autonome embarque explicitement les trois modèles du jeu et les 150 MP3. Les deux anciennes images de pause transférées en réserve invalidaient le comptage précédent. Le contrôle hors connexion vérifie le silence initial, les fiches, la reprise et l’absence de requête HTTP. La mesure de cadence ne compte ni les captures de documentation ni les temps de compilation.

À la demande de LN, envoi des neuf premiers commits dès la réussite des tests puis second envoi avec les contrôles finaux. Les médias de preuve sont versionnés hors de la distribution web.

## Effets spéciaux (prompt 7)

Chaque choix que le prompt 7 ne fixait pas, avec sa raison. La [recherche](recherche-effets.md) donne les sources, l'[audit et la direction](effets.md) donnent les règles et les mesures.

- **Un lot dynamique maison plutôt que le système de particules de PlayCanvas.** `src/vfx/` écrit lui-même deux tampons de sommets par image (dessin encré, additif). Raison : le composant du moteur ne sait pas émettre une rafale pilotée par un événement du match, coûte un appel de dessin par émetteur et n'offre pas le contour d'encre. Deux appels pour tous les effets du terrain, testés en profondeur : un joueur placé devant un effet le cache.
- **Atlas peint au chargement, en masques.** Les formes sont tracées sur un canvas 2D (2 048 × 1 024, moitié en Économie) : rouge = intérieur, vert = rehaut, bleu = ombre, alpha = couverture. Le matériau en tire le trait d'encre des personnages et trois valeurs de la teinte. Raison : aucun fichier ajouté au jeu, un seul style imposé par construction, et la teinte d'équipe ou de signature s'applique sans redessiner.
- **Le moteur d'effets est pur.** `moteur.ts`, la réserve, les rubans, les moments et la caméra ne touchent ni au DOM ni à PlayCanvas. Raison : plafonds, surface additive, limites de confort, identité Wi-Fi et allocations se testent sous Node, sans navigateur.
- **Les effets se déduisent des « moments ».** `moments.ts` lit `m.events` et quelques transitions d'état, rien d'autre. La graine du hasard d'un effet est le type du moment, son rang dans la partie et le joueur : l'invité, qui reçoit les mêmes événements dans le même ordre, dessine les mêmes éclats. Le générateur des effets est séparé de celui du match et de `Math.random`.
- **Arrêt sur image au rendu seulement.** Pendant deux à cinq images, la scène n'est pas redessinée ; la simulation, le réseau et le son continuent. Raison : la simulation à 120 Hz et le Wi-Fi ne doivent jamais attendre un effet. Un par seconde au plus.
- **Le ralenti des effets ne ralentit que les effets.** `feel.slowFor` étire le temps des particules et des rubans. Les deux ralentis qui existaient déjà dans la simulation (célébration, combo d'équipe à 0,6) restent tels quels.
- **Deux éclairs par seconde au plus**, alors que WCAG 2.3.1 en tolère trois : marge pour les cas où deux effets se suivent. Aucun éclair plein écran pendant le jeu.
- **« Réduire les effets » est l'option « Effets réduits » existante**, renommée et étendue : elle coupe secousses, éclairs, arrêts sur image, ralentis et resserrements du champ, et garde particules et sons. Raison : une seule option de confort, déjà mémorisée chez les joueurs (`pg.effects.reduced`) et préréglée par le système.
- **Qualité Auto / Élevée / Économie sur un seul bouton**, ajouté à la même section des options (`pg.effects.quality`). Auto part de l'appareil (téléphone à quatre cœurs ou 4 Go au plus : Économie), baisse après deux fenêtres de 90 images dont plus de 40 % dépassent 20 ms, et ne remonte qu'après douze fenêtres propres, deux fois au plus par partie. Raison : pas de va-et-vient visible.
- **Plafonds.** Élevée : 640 particules, 4 rubans de 28 points, 20 % de l'écran en additif. Économie : 224 particules, 2 rubans de 16 points, 9 % en additif, moitié moins de particules par recette. Quand la réserve est pleine, une particule clé remplace la plus avancée des particules d'ambiance.
- **« Aucune allocation » se juge en régime permanent.** Le code des effets ne crée ni objet, ni tableau, ni fermeture en jeu. V8 alloue toutefois les nombres temporaires d'une fonction tant qu'elle est interprétée, ce qui arrive au code rare (un but). Le test rejoue trois fois le même match de deux minutes, garde le minimum par image, exige 99,5 % d'images sans allocation hors moments et borne les images de moment à 4 Ko en moyenne.
- **Le calque 2D est découpé par famille** (`src/vfx/calque/`) et ne garde que ce qui appartient à l'écran. Raison : cinq chantiers parallèles sans se marcher dessus, et une liste claire de ce qui doit encore rejoindre le terrain.
- **Plan de tournage réduit.** Les clips sont rendus sans carte graphique (WebGL logiciel, environ une demi-seconde par image). La matrice complète du prompt (chaque moment × deux vues × deux formats × jour et nuit × quatre stades) aurait demandé plusieurs milliers de clips. Trois paliers la remplacent : tous les moments une fois en 960 × 540, douze moments clés en vue de jeu et en 390 × 844, quatre moments en 1 920 × 1 080 de jour et de nuit, plus une image fixe de l'éclatement de but dans les dix stades, de jour et de nuit. Détail dans [le dossier des clips](renders/effets/README.md).
- **Les débits ne sont pas mesurés ici.** Le rendu logiciel ne dit rien d'un Mac ni d'un téléphone. Les budgets vérifiés sont ceux qui ne dépendent pas de la carte graphique : particules vivantes, surface additive, appels de dessin, allocations, poids. Le débit reste à relever avec `?mesure=1` sur le Mac de LN et sur un téléphone.
- **Une branche poussée au fil de l'eau, fusionnée à la fin.** À la demande de LN en cours de route, le travail est poussé étape par étape sur la branche `effets-prompt-7`, puis fusionné dans `main` après vérification qu'aucun conflit ne reste (seul le journal en avait un, avec la bande-annonce). Auteur `ln-dev7`, sans pull request.

# Personnages (prompt 6)

18 décembre 2026. Chaque choix que le cahier des charges ne fixait pas, avec sa raison. Les lectures qui les fondent sont dans [recherche-personnages.md](recherche-personnages.md).

## Poste de travail

- Le travail se fait sur une copie du dépôt sous Linux, deux cœurs, sans carte graphique. Blender 5.3.1 y tourne comme module Python `bpy`, appelé par une passerelle nommée `blender`. Contrôle de fidélité avant tout changement : `node scripts/motion-glb.mjs` y reproduit `public/models/motion.glb` à l’octet près (SHA-256 `d6793c58…`), et les 412 tests passent.
- Les captures passent par Chrome en rendu logiciel. Elles servent à juger les formes et les poses. Elles ne mesurent ni le débit ni le coût GPU : le seuil de 60 images par seconde sur Android reste à mesurer sur un téléphone.
- `scripts/renders.mjs` ne trouvait plus sa cible dans `scene.ts` depuis la 0.9 (le retour de `createScene` avait changé). Le motif de remplacement est élargi. Les 90 captures « avant » de `docs/renders/personnages/*/avant/` viennent du code 0.9.0 (`c0f33eb`).
- Chaque chantier a sa branche et son dossier de travail, puis tout est intégré sur `main`. Un seul push à la fin.

## Ordre et découpage

- La forme de repos des épaules (peau et ligne d’épaule du maillot) est fixée à l’étape du squelette, par une seule personne. Les cinq chantiers parallèles en dépendent tous : la régler dans deux chantiers à la fois aurait donné deux épaules différentes.
- Les os dont les cinq chantiers ont besoin sont créés avant le gel, y compris les os de tissu du haut du corps. Après le gel, seuls les poids et les pilotes changent.
- Une couche « corps » (`src/corps/`) s’applique après toutes les poses de jeu, depuis un seul appel dans `scene.ts`. Le code de jeu continue d’écrire ses angles dans le repère du bassin ; la couche les ré-exprime dans la nouvelle hiérarchie. Raison : les fichiers partagés avec le prompt 4 (`keeperPose.ts`, `strike.ts`, `throw.ts`, `celebration.ts`) n’ont presque pas à changer.
- Chaque chantier écrit dans ses propres fichiers de `src/corps/` pour limiter les conflits de fusion.

## Squelette retenu avant le gel

De 50 à 66 os par personnage.

- `Pelvis` sous `Body`, porte les cuisses. Le bassin peut tourner et basculer sans entraîner le buste.
- `ClavicleL/R` sous `Chest`, pivot près du sternum, puis `Arm`. La rotation du buste passe enfin dans les bras.
- Chaîne `Body` → `Spine` → `Chest` → `Neck` → `Head`. La jonction cou-tête se règle à la source au lieu de recopier 34 % d’un angle.
- `ArmTwist` (fraction 0,25, estimation), `ForearmTwist1` (⅓) et `ForearmTwist2` (⅔), `Hand` à 1. Calcul de la perte de rayon à 90° de pronation en skinning linéaire : 29 % sans os de torsion, 3,4 % avec les tiers. PlayCanvas n’a pas de skinning par quaternions doubles ; les os de torsion sont la réponse habituelle.
- Tissu : `Drape` sous `Body` (les huit `Hem` passent dessous, mêmes positions), `YokeL/R`, `BackL/R`, `Collar` et `Bib` sous `Chest`. `Drape` reste sous `Body` : sous `Chest`, 20° de buste penché enfonceraient l’ourlet avant de 12 cm dans le ventre, et sans pilote (niveau léger) on retrouve le comportement actuel.
- Le maillot ne prend aucun poids sur les clavicules ni sur les os de torsion : un tube de tissu ne tourne pas avec l’humérus, le bras tourne dedans.

## Nombres de départ tirés de la recherche

Ce sont des points de départ, réglés ensuite sur capture.

- Clavicule : montée de 0,15° par degré d’élévation du bras au-delà de 30°, plafond 18° ; avance 0,20° par degré bras devant ; recul 0,15° par degré bras derrière (conversion vers un seul os depuis les mesures de Ludewig 2009 : estimation).
- Lacet du thorax et du bassin : marche ±4° et ±4°, trot ±12° et ±3,5°, course ±13° et ±6°, sprint ±14° et ±8° (Pontzer 2009, Preece 2016, Nagahara 2017). Le déphasage diffère selon les études : il se règle sur capture.
- Buste au sprint stabilisé : environ 10°, contre 19° dans le code. Le reste de l’inclinaison vient de l’accélération.
- Rotation de la tête répartie le long de la colonne : lacet 5 / 10 / 30 / 55 % sur `Spine`, `Chest`, `Neck`, `Head` (estimation calée sur les mesures cervicales).
- Yeux : la paupière supérieure couvre 10 à 15 % du diamètre de l’iris au repos (aujourd’hui 0 %, avec du blanc au-dessus : c’est ce qui donne l’air dessiné). Suivi vertical du regard : 0,75 pour la paupière supérieure, 0,5 pour l’inférieure.
- Cheveux : masse opaque et cartes au bord seulement, en alpha-à-couverture, sans tri de transparence. Tresses, queues et locks sur six chaînes de trois os.
- Plongeon du gardien : le cahier des charges dit « appel du pied côté balle ». Les mesures lues (Ibrahim 2019 et 2020) montrent que ce pied fait le premier pas et la dernière poussée, mais que la première poussée vient de la jambe opposée. On suit la mesure.
- Le lissage des bras de `locomotion.ts` dépendait de la fréquence d’affichage (fraction fixe par image). Il est remplacé par `1 − exp(−dt/τ)`.

## Squelette, détail

Étape 3 du prompt 6, 18 décembre 2026. Le squelette est gelé à la fin de cette étape : après elle, seuls les poids, les pilotes et les formes changent. La table des os est dans [scripts/squelette.mjs](../scripts/squelette.mjs), le contrat de la couche corps dans [personnages.md](personnages.md#squelette-010-et-couche-corps), les mesures dans [tests/squelette.test.mjs](../tests/squelette.test.mjs).

### Les 66 os

Par personnage, 50 os avant, 66 après. Les 50 os d'avant gardent leur nom et leur position monde au repos (écart maximal mesuré sur les huit squelettes : moins de 1 µm). Toutes les rotations locales sont nulles au repos, seule `Head` garde son échelle.

| Groupe | Os | Nombre |
| --- | --- | ---: |
| Racine et tronc | `Body`, `Pelvis` (neuf), `Spine`, `Chest` | 4 |
| Jambes, sous `Pelvis` | `Thigh`, `Shin`, `Foot`, `Toe`, `Short`, `Rear`, gauche et droite | 12 |
| Épaules et bras, sous `Chest` | `Clavicle` (neuf), `Arm`, `ArmTwist` (neuf), `Forearm`, `ForearmTwist1` et `ForearmTwist2` (neufs), `Hand`, `Cuff`, `Sleeve`, gauche et droite | 18 |
| Cou et tête, sous `Chest` | `Neck`, `Head`, `Socket`, `Eye`, `Light` gauche et droite, `Hair` | 9 |
| Bas du maillot, sous `Body` | `Drape` (neuf), `Hem0` à `Hem7` et leurs `Tip` | 17 |
| Haut du maillot, sous `Chest` (neufs, sans poids) | `YokeL/R`, `BackL/R`, `Collar`, `Bib` | 6 |

Les cheveux n'ont pas d'os dans le modèle : les coupes sont construites à l'exécution (`haircuts.ts`), et des chaînes de tresses se créent de la même façon, sous `Hair`.

### Pivots

- **`Pelvis`** : même position que `Body`, translation nulle. Raison : les cuisses gardent leurs translations au bit près, donc les jambes du nouveau squelette sont identiques à celles d'avant tant que le bassin est au repos (0 mm d'écart mesuré aux genoux et aux semelles).
- **`Clavicle`** : (±0,025 ; 1,355 ; 0,030) m, soit (±0,025 ; +0,065 ; +0,030) depuis `Chest`. C'est l'articulation sterno-claviculaire : près de l'axe, à la hauteur de la clavicule sculptée dans `patron.py` (crête à 1,36 m), au tiers avant du thorax (le sternum est à z = 0,09). Bras de levier jusqu'à l'épaule : 0,187 m. 20° d'élévation montent le pivot du bras de 6,4 cm (mesuré : 6,4 cm sur le modèle), la recherche demandait 4 à 6 cm pour 18°.
- **`ArmTwist`** : à l'épaule, sur le pivot de `Arm`. C'est une feuille : elle ne porte ni le coude ni la manche.
- **`ForearmTwist1`, `ForearmTwist2`** : au tiers et aux deux tiers de l'axe coude → poignet (le décalage de `Hand` depuis `Forearm`), feuilles elles aussi.
- **`Neck` et `Head`** : mêmes positions monde, parents changés (`Chest` puis `Neck`).
- **Os de tissu** : positions de la recherche tissu § 3.1, reprises telles quelles. La retouche des épaules n'a pas déplacé le point de col (0,123 ; 1,383), donc `Yoke` et `Collar` n'ont pas bougé.

### Torsion : emplacement, sens, parts

- Avant-bras, variante A de la recherche : la rotation locale de `Forearm` est séparée en balancement et en torsion autour de l'axe coude → poignet. `Forearm` ne garde que le balancement (part 0), `ForearmTwist1` reçoit ⅓ de la torsion, `ForearmTwist2` ⅔, et la torsion entière est reportée dans la rotation locale de `Hand` (part 1). Raison : l'origine de `Hand` est sur l'axe, donc la main garde exactement la pose monde écrite par le jeu, et `Cuff`, enfant de `Forearm`, hérite du balancement sans la pronation sans rien faire de plus.
- Bras : `Arm` garde toute sa rotation, parce qu'il porte le coude. `ArmTwist` tourne en sens inverse de 75 % de la torsion du bras autour de l'axe épaule → coude : la calotte de l'épaule ne reçoit que 25 % (part fixée par l'orchestrateur, estimation de la recherche). La torsion se mesure dans le repère de la clavicule.
- `Sleeve` : la passe de torsion déplace son pivot et publie `pose.detorsion`, que `tailoring.ts` applique avant la rotation du ressort. La manche suit le balancement du bras, pas sa torsion.
- Les parts sont des nombres de la passe (`TORSION` dans `src/corps/index.ts`), pas des poids : elles se règlent sans recompiler le modèle.
- **À l'étape du squelette, la passe est écrite et testée mais au repos** (`reglages.torsion = 0`) : toute la torsion reste dans `Arm` et `Forearm`, comme avant. Raison : le cahier des charges demande que cette étape rende les poses d'avant, torsion au repos. Le chantier « corps » l'active depuis `src/corps/epaules.ts`.
- Limites connues de la passe : la séparation balancement / torsion est indéfinie quand le balancement vaut 180° ; quand le jeu allonge l'avant-bras (prise de balle de la touche), le report de la torsion vers la main n'est exact qu'à l'échelle près.

### Poids

- Règle générale : les nouveaux poids **raffinent** les anciens sans rien déplacer au repos. `Body` → `Pelvis` et `Spine` (rampe lisse de 0,99 à 1,15 m, centrée sur le pivot de `Spine`), `Chest` → `Chest` et `Clavicle` (champ nul au sternum, sous l'aisselle et sur le cou, entier sur le dessus de l'épaule), `Arm` → `ArmTwist` et `Arm` (la retenue se relâche sur 55 % du bras), `Forearm` → `Forearm`, `ForearmTwist1`, `ForearmTwist2` (chapeaux linéaires centrés sur 0, ⅓ et ⅔ : la torsion croît linéairement le long de l'avant-bras). Quatre influences au plus, somme 255.
- Mains : la main sculptée commence à 88 % de l'avant-bras. Sa part hors poignet passe de `Forearm` à `ForearmTwist2`.
- Raccord de l'épaule, sous le maillot : le bord de l'emmanchure prend jusqu'à 40 % de `ArmTwist`, les deux premiers anneaux du bras 35 % et 12 % de ceinture scapulaire (plus du côté tourné vers le corps). Raison : avant, tout le pli tenait sur une rangée d'arêtes. Mesure sur le patron complet, bras levé à 150° sur le côté : 17 triangles retournés avant, 4 après ; bras levé devant à 170° : 10 avant, 11 après (ils sont tous dans le repli de l'aisselle, déjà replié au repos) ; étirement maximal des arêtes 4,3 avant, 2,1 après. Ces faces sont sous le maillot et ne sont pas dans le modèle distribué : le raccord compte pour le chantier « tenues », qui pondère le maillot depuis cette peau.
- Le rang du haut de l'emmanchure borde la peau visible dans le col : il garde ses poids d'avant, pour ne pas bouger avec le bras sous le maillot.
- Vêtements : `transfert.py` part des poids de la peau d'avant la 0.10 (`w0`). Le maillot et le maillot de gardien ne prennent donc aucun poids sur `Clavicle`, `ArmTwist` ni `ForearmTwist`, et leur bas reste sur `Body` (le chantier « tenues » le passera sur `Drape`). Le short prend `Pelvis` là où il prenait `Body`.
- Contrôle avant la retouche des épaules : sur les dix maillages de P0, P2 et P5, 0 sommet déplacé et 0 poids différent une fois les nouveaux os repliés sur les anciens (comparaison au modèle du commit `2075ba7`).

### Forme de repos des épaules

- Cible : **20° sous l'horizontale** sur la ligne du maillot, du point de col (rang 10, sur le côté) au sommet de la tête de manche. Raison : la recherche donnait 18 à 24° (estimation), la référence de LN montre une ligne de cet ordre, et à 20° la tête de manche passe sous le prolongement de la ligne col → épaule. Mesuré : 8,1° avant, 20,0° après, sur le maillot et le maillot de gardien des huit personnages. Segments successifs : 15,7°, 21,7°, 39,2°, 67,3° (aucun angle droit : la pente croît à chaque anneau).
- Moyens : le sommet extérieur de la tête de manche descend de 37 mm (1,3595 → 1,3225 m), l'anneau suivant de 17 mm, le haut de l'emmanchure de 4 mm. La moitié des anneaux tournée vers le corps garde son inclinaison : l'aisselle ne change pas.
- Peau : cible 18°, de la base du cou au sommet du deltoïde. Mesuré 14,1° avant, 17,75° après (dessus du deltoïde abaissé de 11 mm, haut de l'emmanchure de 4 mm). La peau est un peu moins pentue que le maillot parce que le tissu est plus loin d'elle au col (17 mm) qu'au deltoïde (12 mm).
- Inchangés, mesurés : demi-largeur du maillot 0,3933 m, du maillot de gardien 0,4165 m, sommet du col 1,4115 m, point de col 1,3832 m, base du cou de la peau, pivots, bord de manche.
- Les plis, l'aisance et les ouvertures ne sont pas touchés (chantier « tenues »).

### Couche corps

- **Problème.** Le code de jeu écrit la position locale de `Arm` dans le repère de `Body` (`upper.setLocalPosition(side*.205,.404…)`, sept endroits dans `scene.ts`, `stride.ts`, `celebration.ts`, `pickupPose.ts`, `courtyard.ts`), ses rotations locales comme si `Arm` et `Head` pendaient de `Body`, et lit ou écrit aussi des positions et rotations monde (prise de balle de `throw.ts`, mains du gardien). Le prompt 4 écrit en ce moment du code du même genre.
- **Choix : une « phase de jeu ».** Entre `reprendre()` et `appliquer()`, le squelette présente au code de jeu le repère de `Body` : `Spine`, `Chest`, `Neck` et `Clavicle` ont une rotation nulle et `Clavicle` est rabattue sur l'origine de `Body`. Le parent de `Arm` coïncide alors avec `Body` : toutes les écritures et lectures d'avant, locales ou monde, valent ce qu'elles valaient. `appliquer()` remet la hiérarchie en place, pose le tronc et les clavicules, puis ré-exprime cou, tête et bras pour qu'ils gardent la pose monde écrite.
- Raison du rabattement plutôt que d'une conversion des sept écritures : aucun fichier partagé n'a à changer sa façon d'écrire, et du code écrit contre l'ancien squelette continue de marcher après fusion.
- Si un personnage visible n'est pas passé par `appliquer`, il se rend comme l'ancien squelette, sans mouvement du tronc ; seule la peau pondérée sur la clavicule serait décalée. Un filet dans le `prerender` de `scene.ts` applique la couche dans ce cas.
- **Qui possède `Spine` et `Chest` : la couche.** La piste de buste des allures n'écrit plus l'os : `locomotion.ts` la remet à la couche (`demande.buste`). `fabric.ts` ne remet plus `Chest` à zéro : la couche met le buste au repos hors des gestes libres (`ctx.libre`), le tissu lit la pose. `neck.ts` ne touche plus aux os : il calcule, la couche applique.
- **Ordre dans `scene.ts`** : `reprendre()` pour tous au début de `frame()` et de `showcase()` ; poses de jeu ; `incarner()` (le seul appel de `appliquer`) ; tissu et correction des appuis (`r.cloth`) ; regard. Raison : le solveur d'appuis doit voir le bassin final, et le tissu la pose finale.
- À cette étape la couche reproduit exactement l'ancien comportement : `suivi = 0` (tête et bras gardent la pose monde du jeu), clavicules, bassin et torsion au repos.
- Écarts voulus avec l'ancien comportement : le buste revient à zéro quand la piste d'allure ne joue pas (avant, il restait figé sur sa dernière valeur pendant un but) ; la nuque est calculée avant le tissu et non après (même image, même résultat).
- `tailoring.ts` lit l'inclinaison des bras dans la pose écrite (`pose.ecrit`) et non dans la rotation locale ré-exprimée : le correctif « bras levés » se déclenche comme avant.
- `locomotion.ts` : le retard des bras est `1 − exp(−dt/τ)`, avec τ = 15,4 ms en ligne droite et 28,7 ms en virage serré, équivalents exacts à 60 Hz des fractions 0,66 et 0,44 appliquées jusque-là une fois par image.

### Contrôles de parité

Trois contrôles, du plus large au plus proche du rendu. Tous comparent au code et au modèle du commit `2075ba7`.

- **Test Node** (`tests/squelette.test.mjs`) : le même code de pose joué sur le squelette d'avant (`tests/fixtures/squelette-0.9.json`) et sur le nouveau, couche corps comprise. 43 120 poses : repos et cinq allures sur les huit squelettes, quatre matchs simulés (course, frappe, tacle debout et glissé, gardien, prise, touche), touche armée puis lancée, 40 arrêts et 18 plongeons de penalty, cinq célébrations. Écart de position maximal sur les 50 os communs : 0,021 mm (avant-bras du gardien au penalty), 0,004 mm ailleurs. Genoux et semelles : 0 mm, sauf 0,002 mm au penalty. C'est le bruit d'arrondi en simple précision à 20 m de l'origine.
- **Moteur réel** : une sonde lance le vrai `scene.ts` dans Chrome pour l'ancien code et pour le nouveau, pose un joueur comme `scripts/renders.mjs` (repos, course, sprint, virage, arrêt, frappe, tacle, touche, plongeon), et relève la matrice monde de chaque os sur trois images. 33 relevés : écart de position maximal 0,002 mm, aucune différence d'orientation au-delà de 5 × 10⁻⁶ sur les 50 os communs.
- **Captures** : 76 captures (`renders.mjs --lot tenues,pieds,tacles,visages`, 1 920 × 1 080 et 390 × 844) prises sur le squelette neuf **avant** la retouche des épaules, comparées pixel à pixel aux captures « avant ». Part de pixels qui diffèrent de plus de 24 niveaux sur 255 : 0,008 % au plus (19 captures identiques au pixel près). Le reste est du bruit d'encodage WebP.
- La sonde a trouvé un défaut que le test Node ne voyait pas : la couche recevait 0,2 s à la première image, comme le tissu, alors que la nuque d'avant recevait la durée réelle. La nuque et la colonne partaient de leur cible au lieu de la rejoindre, soit 4° d'écart sur `Neck` pendant 0,3 s. Corrigé : la couche reçoit la durée réelle, et le contexte porte un drapeau `coupure` à part.
- Un écart de 7 cm aux pieds pendant les tacles glissés est apparu en cours de route. Cause : `clearGrass` de `duels.ts` choisit le coin de semelle le plus bas, deux coins sont à égalité au dixième de micron, et la translation des cuisses avait été arrondie au micromètre en changeant de parent. Les translations qui ne changent pas sont maintenant recopiées au bit près.

### Budgets

- `public/models/motion.glb` : 1 913 056 octets (1 887 980 avant), sous le plafond de 2,6 Mo. `public/models/anims.glb` : 43 200 octets.
- `npm run bench-cloth`, corps, ressorts et matrices pour huit joueurs : temps écoulé au 95ᵉ percentile de 0,20 à 0,31 ms sur le poste de travail (0,19 à 0,23 ms avec l'ancien code sur la même machine, qui est environ deux fois plus lente que le Mac de référence). Détail dans [bench-cloth.md](bench-cloth.md). Budget de 0,5 ms tenu ici ; à refaire sur le Mac.
- Traversées : 0 sur les 324 poses de l'échantillon existant (`tests/tenues.test.mjs`), torsion au repos comme torsion répartie.
- `art/motion.blend` est régénéré par `scripts/studio.py` avec la passerelle `bpy` ; le script vérifie 66 os par armature et les nouveaux parents.

### Cinématique inverse

`src/corps/ik.ts` : deux os, vecteur de pôle, pour le bras comme pour la jambe. Le milieu de la chaîne est une charnière dont l'axe est commun aux deux os en repère monde : pas de torsion au coude, et le pli se fait toujours du côté du pôle. Portée bornée à 98,5 % de la longueur (pli minimal 20°, pas de verrouillage). Quand le pôle s'aligne avec l'axe, la dernière direction du coude est gardée. Allongement optionnel pour les prises de balle. Mesuré : 0,001 mm d'écart au plus sur 480 cibles par bras.

### Shader et compilateur

- `src/ink.ts` reçoit trois points d'insertion nommés, alimentés par `src/encre/tissu.ts`, `yeux.ts` et `cheveux.ts` (déclarations, lumière, couleur, autres morceaux). Vides, ils laissent le texte du shader identique au caractère près.
- `scripts/motion-glb.mjs` : la table des os sort dans `scripts/squelette.mjs`. Le reste n'est pas découpé : les yeux sont déjà dans `orbit.mjs`, la doublure et les correctifs dans `doublure.mjs`, les patrons dans les scripts Python, et les fonctions restantes (`build` pour la peau, `outfit` pour les tenues, `shapes` pour le visage) sont des blocs distincts du fichier.

## Intégration des cinq chantiers

Étape 5 du prompt 6, le 19 décembre 2026. Les cinq branches (`p6-corps`, `p6-tenues`, `p6-cheveux`, `p6-gardien`, `p6-visage`) sont rejouées sur `main` par `git cherry-pick`, sans commit de fusion. `motion.glb` est recompilé depuis les scripts fusionnés à chaque commit qui le touche. Chaque choix ci-dessous a été pris sans question, avec la mesure qui le justifie.

### Conflits

- `public/models/motion.glb` (corps, tenues, visage) : binaire régénéré par `node scripts/motion-glb.mjs`, jamais choisi d'un côté.
- `tests/visages.test.mjs` : les tests du chantier visage sont gardés, le test « Coupes » est retiré comme le voulait le chantier cheveux (repris dans `tests/cheveux.test.mjs`), l'import de `squads` reste pour les tests du visage.
- `tests/corps.test.mjs` attendait `Smile, Blink, Focus` en tête des clés de la peau ; le visage a remplacé `Blink` par `Blink_L/R` et ajouté `Lid_L/R`. Le test vérifie maintenant les treize clés du visage dans leur ordre, les deux du coude après.
- `tests/fixtures/parite.mjs` : `nouveau()` coupait les étages (corps) et mettait l'étage du gardien au repos (gardien). Les tests du gardien passent maintenant par `joueur()` (`tests/fixtures/vivant.mjs`) : tous les étages actifs, vitesse, horloge et regard du match dans le contexte. Avec les étages coupés, l'étage du gardien n'était plus appelé du tout et cinq de ses tests échouaient.

### Taille du modèle

Après fusion `motion.glb` pesait 2 024 180 octets et la somme `motion + anims + town` 4 920 872, au-dessus du plafond de 4,9 Mo de `tests/motion.test.mjs`. Le plafond n'est pas relevé. Les normales étaient arrondies au pas de 1/511, qui ne tombe pas juste en binaire : chaque flottant gardait une mantisse pleine et Meshopt les compressait mal (616 ko). Au pas de 1/512, même précision (9 bits), elles prennent 405 ko. Le modèle fait 1 813 440 octets (1 913 056 au départ de l'étape 4, 1,89 Mo avant le prompt 6) et la somme 4 710 132 octets. Même pas d'arrondi qu'avant, donc même erreur d'angle (0,06° au plus) : rien ne change à l'image.

### Ce qui cassait une fois ensemble

1. **Torsion du bras et manche.** La couche corps séparait la torsion de l'humérus par le plus court chemin depuis la pose de repos. Le bras est incliné de 20° au repos : une flexion écrite autour de X prenait 32° de torsion à 80°, 139° bras levés à 165° (paradoxe de Codman). Le chantier tenues a mis la manche sur `Sleeve`, hors torsion, en la réglant avec la torsion à 0 : la manche tournait donc d'autant autour du bras et traversait l'épaule (122 croisements à la touche). `torsionBras` (`src/corps/rotations.ts`) mesure maintenant la torsion comme la part autour de l'axe du bras de ce que la pose ajoute à sa flexion-abduction (ses angles d'Euler X et Z) : nulle pour toute rotation écrite autour de X, de Z ou des deux, sans point indéfini bras levé. Écarté : une référence par direction seule (plus court chemin depuis une pose centrale), qui ne peut pas annuler à la fois la flexion et l'abduction (89° d'erreur au mieux sur l'échantillon).
2. **Report de poids au repos et bas du maillot.** Le buste penche de 5,2° à l'opposé de la hanche d'appui ; le bras, porté par le buste, penchait avec lui et son coude entrait de 2,4 cm dans le bas du maillot que la hanche pousse de 2 cm (208 croisements en 14 s de repos sur le gabarit 4, 12 sur le 1). Le bras qui pend reste maintenant vertical et celui du côté de l'appui s'écarte de 3° (`REPOS.bras`, `src/corps/epaules.ts`). 0 croisement sur 8 personnages × 14 s.
3. **Ourlet et short en course.** La capsule de collision du bassin (rayon 0,125) était posée à la surface du short : quand le buste se redresse en course, l'ourlet entrait dans le dos du short (24 poses de course sur 925 en match simulé). Capsule portée à 0,14 de rayon et 0,075 de demi-longueur, 15 mm hors du short : 1 pose sur 925, celle qui existait étages coupés (jambes croisées).
4. **Manche longue du gardien et pronation.** L'avant-bras sculpté est 5 cm devant l'axe de son os au poignet. Torsion répartie, la peau et le gant suivent les os de torsion ; la manche, pondérée sur `Forearm` et `Cuff`, restait en place : le tissu passait 7,4 cm sous le sol en plongeon et l'avant-bras sortait de la manche. La part `Forearm` de la manche longue se répartit maintenant sur `ForearmTwist1/2` comme la peau (`scripts/transfert.py`), et `Cuff` recopie la rotation de `ForearmTwist2` en fin de couche (`pose.poignet`, composée avec le battement dans `src/tailoring.ts`). Tissu au plus bas : −33 mm en plongeon (−29 dans la branche du gardien, limite −45), +14 mm au penalty. `tests/squelette.test.mjs` admet ces deux os dans le maillot de gardien, et eux seuls.
5. **Épaules du gardien.** La clavicule automatique (corps) et les clavicules écrites par l'étage du gardien s'additionnaient : main d'appui à 7,7 cm du sol au penalty (limite 6), paume à 61 mm du ballon à la relance (limite 60). Quand `etat.gardien` ou `etat.penalty` est vrai, la clavicule automatique ne garde que la respiration. Main d'appui 2,0 à 5,8 cm, paume à 54 mm : les valeurs de la branche du gardien, cette fois tous étages actifs.
6. **Col et cou.** Le cou élargi du chantier visage ramenait l'ouverture de la nuque de 27 à 23 mm (seuil de 24 du chantier tenues). Le dos du col recule de 4 mm (`scripts/couture.py`) : 26,9 mm.
7. **Mesure des cheveux.** `tests/cheveux.test.mjs` lisait le repère de `Chest` après le retour en phase de jeu, où il n'a plus de rotation ; le buste tourne de 10° avec la tête depuis que les étages sont actifs, et le maillot semblait sortir de 36 mm des volumes de collision. Les repères sont lus dans la pose appliquée : 19 mm (limite 20), cheveux à 55 mm au moins du maillot des épaules.
8. **Ordre du `prerender`.** Le filet de la couche corps et la projection du regard de `scene.ts` s'inscrivent maintenant avant l'encre et les rigs, donc avant les ombres de contact du tissu et la simulation des cheveux. Les deux écouteurs nouveaux ne font rien pour un rig désactivé (test `enabled` pour le tissu, simulation avancée seulement quand `locks()` a été appelé).
9. **Niveau de détail léger.** Il coupe les particules de l'ourlet, les cartes de mèches et la forme du coude (trois modules, même témoin). Forcé sur capture, il rendait un col dont le blanc bavait sur les épaules : les maillages légers étaient simplifiés sur la seule position. `simplifyWithAttributes` garde maintenant les frontières de couleur, à nombre de triangles égal.

### Sondes ajoutées ou corrigées

- `scripts/fit-probe.mjs` et `scripts/bench-cloth.mjs` passent à la couche corps la vitesse, la phase de foulée et l'horloge, comme `scene.ts`. Sans elles la couche croyait le joueur au repos (report de poids pendant la course) et le banc repartait d'une coupure à chaque image.
- Échantillons exigés : 324 poses + 240 gestes + gardien, étages actifs, 0 traversée.
- Hors échantillon, une sonde de quatre matchs simulés (3 500 poses, tous les gestes du jeu, tissu compris) trouve encore des croisements : 14 poses de touche sur 14 (bord de manche contre la tête et la peau du haut de l'épaule, mains serrées sur le ballon), 8 tacles glissés sur 12 (jambe du short contre l'autre cuisse, ourlet contre la cuisse), 9 frappes en course sur 74, 6 poses de course sur 2 344 (jambes croisées). Ils existent étages coupés et ne sont pas levés : glisser davantage la manche (90 mm au lieu de 60) dégage la tête mais rouvre 89 croisements dans l'échantillon exigé (bras en croix). Sur les films de touche de face et de dos, aucun n'est visible : la manche les cache.

### Budgets mesurés

- `npm run bench-cloth`, poste de travail (Xeon 2,1 GHz, 2 cœurs, charge 1,6), trois lancements, huit joueurs, couche corps + tissu + matrices : moyenne 0,40 à 0,42 ms, 95ᵉ centile 0,50 à 0,55 ms au niveau proche ; 0,32 à 0,34 ms et 0,38 à 0,46 ms au niveau léger. **Ce n'est pas une mesure sur le Mac.** Détail et conversion dans [bench-cloth.md](bench-cloth.md) : l'estimation pour le Mac va de 0,21 à 0,80 ms au 95ᵉ centile selon la méthode, donc le budget de 0,5 ms n'est pas démontré. Le banc ne compte ni les cheveux (0,04 ms ici), ni le regard et les expressions (0,023 ms), ni l'étage du gardien actif (0,09 ms par gardien).
- `motion.glb` : 1 813 440 octets (budget 2,6 Mo). 66 os par personnage. Triangles affichés par personnage, encre et doublure comprises, coiffure du modèle exclue : 17 386 au niveau proche (18 455 pour un gardien), 13 800 au niveau léger ; la coiffure construite à l'exécution ajoute 1 247 à 2 358 triangles.
- Fichier autonome `npm run portable` : 12,32 Mo, `node scripts/controle-portable.mjs` réussi dans les trois tailles.
- 60 images par seconde sur un téléphone Android de milieu de gamme : **non mesuré**. Aucun téléphone ni processeur graphique sur le poste de travail (rendu logiciel).

### Captures « après » (étape 6)

- Série `apres` de `npm run personnages` : 178 planches, 15 films, 2 ralentis (25,2 Mo), puis côte à côte avec l'`avant`. Le côte à côte est encodé plus bas que le défaut (`--debit 520k --qualite 66`, option `--qualite` ajoutée au banc) : 22,0 Mo au lieu de 34. Les deux séries font 47,3 Mo dans git, pour 45 visés ; descendre encore abîmait les gros plans comparés.
- Série historique `renders.mjs --tag apres` dans `tenues`, `pieds`, `tacles` et `visages` (90 fichiers, 17,9 Mo). Le lot `mouvements` n'écrit rien dans ce dossier, comme pour l'`avant`. `scripts/planches.mjs` n'est pas lancé sur `personnages/` : il déduit la référence du premier dossier du chemin et prendrait `terrain.webp` pour les tenues et les visages.
- Niveau léger : le banc force le niveau proche. Le niveau léger a été vérifié sur une copie du banc qui le force (quatre planches, un film de course), hors dépôt ; c'est cette vérification qui a montré le col qui bavait.
- Penalty : filmé avec la copie du banc du chantier gardien (`gardien-penalty-bas`), hors dépôt ; le banc du dépôt n'a pas ce film.
- Vu sur les prises, sans correction : la garde du gardien au penalty a les coudes à hauteur d'épaule, avant-bras repliés devant la poitrine ; au contact d'un plongeon court le gant passe devant le visage ; la coupe « court » sur peau claire s'arrête par une ligne horizontale nette à la nuque ; le trait d'encre double par endroits sur l'épaule du maillot en course ; à la distance de match, l'avant et l'après se distinguent surtout par les coiffures et la pente des épaules.

## Fusion avec main

Étapes 9 à 11 du prompt 6, le 19 décembre 2026. `origin/main` (`27a25a5`, 78 commits depuis `c0f33eb` : effets visuels, bandes-annonces et studio, anglais, entraînement relié, réglages, bases Neon et relais, coupe, trophée et célébration d'équipe) est fusionné dans la branche des personnages par un commit de fusion (`eb3f14b`), sans rebase : les deux historiques étaient déjà publiés. Comparaison faite avant la fusion, fichier par fichier ; chaque choix ci-dessous est pris sans question.

### Points de contact

| Nouveauté de `main` | Ce qu'elle touche chez les personnages | Suite |
| --- | --- | --- |
| Remise de la coupe, `src/cup/ceremony.ts` et `ceremony()` de `scene.ts` : capitaine qui soulève la coupe, trois partenaires qui arrivent en courant, applaudissent, sautent et lèvent les bras, photo souvenir | Pose quatre personnages hors de `frame()` : écrit `Body`, `Head`, `Arm`, `Forearm` dans le repère de `Body`, résout les mains par `reachPalm`, appelait `r.neck(dt)` (supprimé par la couche corps) et ne passait ni par `reprendre()` ni par `incarner()`. Seule erreur de compilation de la fusion | Corrigé, voir plus bas |
| `reachPalm` sorti de `grip` dans `src/throw.ts` | Résolution des mains en phase de jeu, lue ensuite par la couche | Rien à changer : la phase de jeu présente le repère de `Body` |
| `scene.ts` : bandeau de but, traits et éclats remplacés par `src/vfx`, tirage commun de la célébration (`matchCelebration`), `localAsset` déplacé dans `streams.ts`, type `PlayerRig` exporté | Même fichier que `incarner`, le filet du `prerender` et les appels de la couche | Fusion automatique. Vérifié : l'appel unique `vfx.frame` et son retour anticipé (arrêt sur image) viennent après `incarner` et le tissu de tous les personnages ; le `prerender` des effets ne lit aucun os |
| `src/vfx/` (cinq familles d'effets) | Ne lit des personnages que `entity` et `head` (position à l'écran). Aucune écriture d'os, aucun morph | Rien à changer. Les effets de sol et l'éclat de l'arrêt se dessinent sur les prises du banc des personnages (voir « Captures ») |
| `src/match.ts` : règles `three` et `sunday` supprimées, petit but de 1,65 m pour tout le petit terrain | `scripts/traversees-match.mjs` et quatre fichiers de tests des personnages créaient des matchs `three` ou `sunday`. En JavaScript, une règle inconnue donne sans erreur un match sans gardien | `sunday` → `timed` (même terrain, mêmes gardiens), `three` → `mini`, dans `tests/squelette.test.mjs`, `corps.test.mjs`, `pieds.test.mjs`, `gardien.test.mjs` et la sonde. Aucun plafond changé |
| `src/locomotion.ts` : messages d'erreur bilingues | Même fichier que les pistes des bras et `poserBras` | Fusion automatique |
| `scripts/renders.mjs`, `scripts/reportage.mjs` (`locale`), `scripts/fit-probe.mjs` (règle `mini`), `tests/stride.test.mjs` | Greffons et sondes modifiés des deux côtés | Fusion automatique, lignes différentes. Les motifs `return {app,frame,` des greffons trouvent toujours leur cible |
| Studio des bandes-annonces (`scripts/tournage.mjs`), banc des effets (`scripts/filme-effets.mjs`) | Greffons de `scene.ts` et `main.ts`, posent des matchs réels | Fonctionnent : une prise filmée et regardée pour chacun |
| Démonstrations d'entraînement, exercices de défense (`training.ts`, `defence.ts`, `course.ts`) | Passent par `Match` et `frame()` | Rien à changer : chemin normal, couche corps comprise. Vu sur une leçon filmée par `scripts/filme-combos.mjs` (`lecons/clavier/jauge` : démonstration, tour passif, trois réussites, leçon validée) et sur le combo `petits/une-deux` ; les fichiers commités de `docs/renders/combos` ne sont pas remplacés |
| `tests/keeperPose.test.mjs`, `tests/spotRig.test.mjs` | Squelette construit à la main depuis `motion.glb`, sans couche | Inchangés par `main` hors de la règle ; passent sur les 66 os |
| Visage | `main` n'appelle que `r.mood(t, sourire, 0)` ; aucune lecture de la clé `Blink` supprimée | Rien à changer |
| `public/cup/trophy_tchin-tchin.glb` (2,8 Mo) | Modèle à part, chargé à la finale et dans l’écran de la coupe ; hors de `motion.glb` et de son plafond. Remplace l’ancien `trophy.glb` (511 760 octets), supprimé | Rien à changer |

Conflits git : `docs/decisions.md`, `docs/journal.md`, `docs/relecture.md` seulement, les deux textes gardés. `docs/architecture.md`, `docs/gardien.md` et les sources se sont fusionnés seuls. `public/models/motion.glb` recompilé depuis les scripts fusionnés : identique à l'octet près (1 915 364 octets).

### La remise de la coupe passe par la couche corps

- `winnerCeremony` reçoit `incarner`, le seul point d'appel de la couche. `pose()` commence par `reprendre()` pour tous les personnages, puis chaque personnage posé appelle `incarner` juste avant son tissu, comme dans `frame()`. `r.neck(dt)` disparaît : la couche répartit la tête, le cou et la colonne.
- **Capitaine.** Les mains tiennent les deux angles du socle. Nouvel état `prise` de la couche (`Etat.prise`) : les poignets restent où le jeu les a mis et le bras est résolu de nouveau depuis l'épaule déplacée par la clavicule, comme pour un ballon tenu, sans le geste de touche ni celui du gardien. Écarté : réutiliser `ramassage` ou `tientBallon`, qui portent aussi l'arc du dos de la touche et le regard vers le ballon. Mesuré par `tests/ceremonie.test.mjs` sur toute la cérémonie : paume à 1,7 mm au plus de l'angle du socle avec `prise`, à 77,6 mm sans (les bras suivent alors le buste et la clavicule, la coupe non). La paume se mesure sur l'os de la main : la couche retire la torsion de `Forearm` pour la répartir.
- **Partenaires.** Course libre pendant l'arrivée (`libre` vrai tant qu'ils avancent : contre-rotation du buste, dos au freinage), puis célébration. Nouvel état `fete` (0 à 1, 1 si absent) : poids de la poitrine sortie et du balancement de `tronc.ts`. Raison : la célébration du match commence sur une coupure de caméra, celle de la coupe se filme sans coupure ; un booléen aurait fait sauter le buste de 14° en une image. Le poids suit les bras qui se lèvent ; le capitaine n'en prend que 35 %, pour que ses mains restent à portée du socle.
- En mouvement réduit, la cérémonie pose la photo avec une durée nulle à chaque image : la couche repart alors de ses cibles (coupure), la pose est la même à chaque image.
- Test ajouté, `tests/ceremonie.test.mjs` (trois tests, sous Node, sans navigateur) : chaque personnage posé passe par la couche une fois par image, aucun ne reste en phase de jeu ; mains du capitaine sur le socle, coude jamais tendu (34,7° de pli au moins), tangage du buste sans saut (4,6° par image au plus, un booléen en donnait 14) ; pose de la photo identique d'une image à l'autre en mouvement réduit.
- Ce que la cérémonie reçoit de la couche sans autre changement : pente et montée des clavicules bras levés, tête au bout du cou, os de torsion, forme du coude, ourlet à particules, cheveux simulés, respiration.

### Captures

- `scripts/personnages.mjs` filme la cérémonie : `trophee` et `trophee-mobile` (caméra de la cérémonie), `trophee-capitaine` et `trophee-capitaine-dos` (mains, épaules, dos), `celebration-equipe` et `celebration-equipe-dos`, `trophee-photo` (pose de la photo en mouvement réduit, caméra tournante). Les mêmes prises filmées sur `27a25a5` servent de référence.
- Les effets de `main` se dessinent dans la scène. Sur les prises du banc ils changent l'image sans changer les poses (`sprint`, `freinage`, `frappe` : 35 à 37 dB contre la série commitée), et de près ils couvrent le sujet : poussière et marques devant le pied d'appui dans `appuis-frappe`, éclat de l'arrêt sur le gardien dans `gardien-plongeon`. Le banc les masque donc par défaut (`visible(false)` du système d'effets), `--effets` les garde.
- Effets masqués, la série `apres` commitée reste exacte après la fusion et n'est pas refaite : `repos`, `sprint`, `freinage`, `frappe`, `gardien-plongeon`, `appuis-frappe` et `appuis-freinage` refaits sont identiques à l'octet près, comme les planches `j0-face` et `j0-epaules-dos` (deux pixels du reflet de l'œil diffèrent sur `j0-face-mobile`). Les sept prises de la cérémonie sont ajoutées à `films/apres`.
- `scripts/renders.mjs` : lots `tacles` et `visages` lancés sur le commit d'avant la fusion et sur le code fusionné. 18 fichiers sur 20 identiques à l'octet près ; les deux images du tacle glissé portent en plus la gerbe d'herbe de `main` au pied, pose identique. Ces images diffèrent de la série commitée dans les deux cas : l'expression d'une prise dépend des lots filmés avant elle dans la même page, et la série commitée enchaînait quatre lots. Elle n'est pas refaite.

### Ce que la fusion laisse de côté

- `tests/cup-browser.test.mjs` et le test « Navigateur » de `tests/language.test.mjs` dépassent leurs délais sur ce poste (rendu logiciel, deux cœurs), sur `27a25a5` seul comme après la fusion. Relancés depuis une copie aux délais allongés, ils passent tous les deux après la fusion. Les fichiers de test ne sont pas modifiés. Le test « Deux navigateurs » de `tests/deux-joueurs.test.mjs`, que `main` a allongé (deux modes, deux langues) sans changer sa limite de 120 s, passe ou non selon la vitesse du poste : 105 s à la première exécution complète, interrompu ensuite, sur `27a25a5` seul aussi.
- Le studio des bandes-annonces remplace `stroke(m,cam.camera!` dans `scene.ts` pour poser sa caméra ; cette ligne n'existe plus sur `main` depuis l'arrivée de `src/vfx`. Seules les prises qui posent leur caméra elles-mêmes (`trio`, `filet`, le but de `tonnerre`) gardent leur cadrage. Défaut de `main`, antérieur à la fusion, laissé tel quel : la vidéo et `brand/` sont hors du périmètre des personnages.
- Les bandes-annonces livrées (`brand/video/*.mp4`) montrent les personnages d'avant le prompt 6 ; elles ne sont pas refaites.
