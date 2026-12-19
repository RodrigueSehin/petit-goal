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
