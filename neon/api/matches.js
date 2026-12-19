// À copier dans api/ à la racine pour activer la route /api/matches (voir neon/README.md).
import {endpoint} from '../neon/lib/http.mjs'
import {matches} from '../neon/lib/matches.mjs'

export default endpoint(matches)
