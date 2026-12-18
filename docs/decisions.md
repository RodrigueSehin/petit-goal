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
- Le salon ordinateur ne s’ouvre qu’à la demande. Le test local a utilisé exclusivement la boucle locale, sur deux onglets. Un jeu en HTTPS peut échanger deux codes WebRTC. Aucun serveur de signalisation ou autre hébergement n’a été ajouté.

## Interface

- Les noms de clubs sont remplacés par des surnoms, dont les Mboms du Bloc et les Têtus du Carrefour. Les prénoms et couleurs d’origine sont conservés. La tenue extérieure change si les deux couleurs principales sont proches. En match, on emploie des formes courtes pour laisser la place au score.
- L’aperçu est un rendu ponctuel de la vraie scène sur un canevas de 612 × 306. Il se déclenche après 65 ms de stabilité du choix et montre les grandes ou petites cages selon le mode. La fermeture sans validation ne modifie pas les préférences.
- Le chargement montre le ballon qui rebondit sous les fanions, devant la ligne des toits au coucher du soleil. La barre mesure les octets décodés des trois fichiers 3D. Le court écran de présentation indique la ville, le terrain et la règle du match. Il n’invente pas de nouveaux téléchargements pour les terrains construits en mémoire.
- Les portraits restent disponibles dans la galerie et le panneau des sanctions. Aucune photo de joueur n’apparaît au chargement. Les écrans respectent la préférence de réduction des animations pour la balle et les transitions du menu.
