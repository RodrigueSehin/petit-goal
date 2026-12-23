// Route /api/leaderboard : code commun dans neon/lib (voir neon/README.md).
// Lecture publique en GET, mise en cache par Vercel.
import {endpoint} from '../neon/lib/http.mjs'
import {leaderboard} from '../neon/lib/leaderboard.mjs'

export default endpoint(leaderboard,{method:'GET',cache:'public, s-maxage=60, stale-while-revalidate=300'})
