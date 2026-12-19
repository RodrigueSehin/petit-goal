// À copier dans api/ à la racine pour activer la route /api/quick (voir neon/README.md).
import {endpoint} from '../neon/lib/http.mjs'
import {quick} from '../neon/lib/quick.mjs'

export default endpoint(quick)
