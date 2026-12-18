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
