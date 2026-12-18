# Mixage du match

Le haut-parleur démarre coupé. [Sound](../src/sound.ts) crée le contexte Web Audio à la demande et dirige les trois pistes vers le même compresseur, avec un gain général de 0,65. Le seuil est de −9 dB et le rapport de 5 pour 1.

- **Effets** regroupe appuis, frappes, montants, contacts, signaux de préparation, sifflet d’engagement et triple sifflet final. Sur le terrain, les seuls cris sont ceux de l’effort, de la frappe et de la joie.
- **Public** regroupe les réactions de la tribune concernée et les ambiances de rue, de pluie ou de plage. Pendant un cri, le fond baisse puis remonte. Le passage d’une moto ou d’une rame attend une accalmie.
- **Musique** joue un motif de quatre notes à l’engagement et au but. La tonalité varie selon le stade.

Le [journal des sons](sons.md) détaille les déclencheurs, les textes, la génération et le cache. Les chœurs synthétiques jouent aussi sans prise régionale. La pause suspend le contexte et la coupure arrête les sources. La simulation et son générateur aléatoire restent indépendants de l’audio.
