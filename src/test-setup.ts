// Avant chaque test : une base neuve en mémoire et un utilisateur vide.
import PouchDB from 'pouchdb-browser'
import memoire from 'pouchdb-adapter-memory'
import { beforeEach } from 'vitest'
import { changerBase, type Base } from './db/base'

PouchDB.plugin(memoire)
let n = 0

beforeEach(() => {
  changerBase(new PouchDB(`test-ecran-${n++}`, { adapter: 'memory' }) as Base)
  localStorage.clear()
  sessionStorage.clear()
})
