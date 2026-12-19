// À copier dans api/ à la racine pour activer la route /api/players (voir neon/README.md).
import {endpoint} from '../neon/lib/http.mjs'
import {players} from '../neon/lib/players.mjs'

export default endpoint(players)
