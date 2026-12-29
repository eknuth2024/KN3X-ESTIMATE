import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';

const error = (status, message) => Object.assign(new Error(message), { status });
const validId = id => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
const image = src => typeof src === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(src);
function validate(doc, finalized) {
  if (!doc || typeof doc.clientName !== 'string' || doc.clientName.length > 500 ||
    !Array.isArray(doc.items) || doc.items.length > 1000 ||
    !doc.items.every(i => i && Number.isFinite(Number(i.qty)) && Number(i.qty) >= 0 &&
      Number.isFinite(Number(i.price)) && Number(i.price) >= 0) ||
    !Array.isArray(doc.photos) || !doc.photos.every(p => image(p?.src)) ||
    !Array.isArray(doc.signatures) || !doc.signatures.every(s => !s || (image(s) && s.startsWith('data:image/png;')))) {
    throw error(400, 'Presupuesto inválido.');
  }
  if (finalized && (!doc.clientName.trim() || !doc.email || !doc.phone || !doc.address || !doc.fecha ||
    !['general','handyman','roofing'].includes(doc.estimateMode) || !doc.items.length ||
    doc.items.some(i => !i.serviceId || !i.unit || Number(i.qty) <= 0 || String(i.price).trim() === ''))) {
    throw error(400, 'Completa los datos del cliente y las partidas antes de finalizar.');
  }
}

export function openEstimates(directory) {
  const db = new DatabaseSync(join(directory, 'estimates.sqlite'));
  db.exec(`
    PRAGMA busy_timeout=5000;
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS estimates (
      number INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE NOT NULL,
      revision INTEGER NOT NULL, finalizedAt TEXT, updatedAt TEXT NOT NULL,
      summary TEXT NOT NULL, document TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS recent_estimates (
      user_id TEXT NOT NULL, estimate_id TEXT NOT NULL REFERENCES estimates(id),
      opened INTEGER NOT NULL, PRIMARY KEY(user_id,estimate_id)
    );
  `);
  const list = db.prepare('SELECT id,number,revision,finalizedAt,updatedAt,summary FROM estimates ORDER BY number DESC');
  const recent = db.prepare('SELECT estimate_id FROM recent_estimates WHERE user_id=? ORDER BY opened DESC LIMIT 10');
  const get = db.prepare('SELECT id,number,revision,finalizedAt,updatedAt,document FROM estimates WHERE id=?');
  const touch = db.prepare(`INSERT INTO recent_estimates (user_id,estimate_id,opened)
    VALUES (?,?,(SELECT COALESCE(MAX(opened),0)+1 FROM recent_estimates WHERE user_id=?))
    ON CONFLICT(user_id,estimate_id) DO UPDATE SET opened=excluded.opened`);
  const write = db.prepare(`INSERT INTO estimates(number,id,revision,finalizedAt,updatedAt,summary,document)
    VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,
    finalizedAt=excluded.finalizedAt,updatedAt=excluded.updatedAt,summary=excluded.summary,document=excluded.document`);
  const next = db.prepare('SELECT MAX(COALESCE(MAX(number),0),100000)+1 AS number FROM estimates');
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try { const result = fn(); db.exec('COMMIT'); return result; }
    catch (err) { db.exec('ROLLBACK'); throw err; }
  }
  function read(id) {
    const row = get.get(id);
    if (!row) throw error(404, 'Presupuesto no encontrado.');
    return { ...row, document:JSON.parse(row.document) };
  }
  return {
    close: () => db.close(),
    list(user) {
      const estimates = list.all().map(({summary,...row}) => ({...row,document:JSON.parse(summary)}));
      return { version:1, estimates, recent:recent.all(user).map(r=>r.estimate_id) };
    },
    read,
    open(user,id) {
      return transaction(() => {
        const row = read(id);
        touch.run(user,id,user);
        return row;
      });
    },
    save(user,{id,revision,document,finalized}) {
      if (!validId(id) || !Number.isSafeInteger(revision) || revision < 0 || typeof finalized !== 'boolean') {
        throw error(400, 'Identificador o versión inválida.');
      }
      validate(document,finalized);
      return transaction(() => {
        const old = get.get(id);
        if ((old?.revision || 0) !== revision) throw error(409, 'Otra sesión modificó este presupuesto. Abre la última versión antes de guardar.');
        if (old?.finalizedAt && !finalized) throw error(409, 'Este presupuesto ya está finalizado. Usa Finalizar para actualizarlo.');
        if (old?.finalizedAt && JSON.parse(old.document).clientName.trim().toLowerCase() !== document.clientName.trim().toLowerCase()) {
          throw error(409, 'El número está reservado para otro cliente.');
        }
        const number = old?.number ?? next.get().number;
        const updatedAt = new Date().toISOString();
        const finalizedAt = finalized ? old?.finalizedAt || updatedAt : null;
        const doc = {...document,estNum:'PN-'+number,localEstimateId:id};
        const {clientName,address,estimateMode,estimateCategory,serviceCategories,pagoPlan} = doc;
        const summary = {clientName,address,estimateMode,estimateCategory,serviceCategories,pagoPlan,estNum:doc.estNum};
        write.run(number,id,revision+1,finalizedAt,updatedAt,JSON.stringify(summary),JSON.stringify(doc));
        if (!old) touch.run(user,id,user);
        return {id,number,revision:revision+1,finalizedAt,updatedAt,document:doc};
      });
    }
  };
}
