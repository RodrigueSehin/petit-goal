// Route /api/matches : code commun dans neon/lib (voir neon/README.md).
import {endpoint} from '../neon/lib/http.mjs'
import {matches} from '../neon/lib/matches.mjs'

export default endpoint(matches)
