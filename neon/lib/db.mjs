import {neon} from '@neondatabase/serverless'

// Client HTTP de Neon : une requête = un aller-retour HTTPS, sans pool à gérer,
// ce qui convient aux fonctions Vercel. DATABASE_URL vient de l'intégration
// Neon de Vercel (ou de la console Neon, chaîne « pooled »).
let client
export function database() {
  const url=process.env.DATABASE_URL
  if (!url) return null
  return client??=neon(url)
}
