// À copier dans api/ à la racine pour activer la route /api/presence (voir neon/README.md).
import {endpoint} from '../neon/lib/http.mjs'
import {presence} from '../neon/lib/presence.mjs'

export default endpoint(presence)
