// Route /api/players : code commun dans neon/lib (voir neon/README.md).
import {endpoint} from '../neon/lib/http.mjs'
import {players} from '../neon/lib/players.mjs'

export default endpoint(players)
