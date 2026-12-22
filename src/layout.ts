// Taille des équipes du match en cours : 3 joueurs de champ (jeu habituel, avec
// ou sans gardien) ou 6 (Maracana). Le match la fixe à sa création. Tout le
// reste du jeu (rendu, tenues, fiches) la lit ici pour associer un indice de
// corps à un camp et à un poste.
export const layout={size:3}
export const setTeamSize=(size:number)=>{layout.size=size}

/** Corps du plus grand match : 12 joueurs de champ à la Maracana, contre 8 au 3 contre 3. */
export const BODIES=12
