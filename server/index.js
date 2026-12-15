// API Riingo — espace client et administration.
// Hébergée sur Render. Base PostgreSQL (DATABASE_URL), emails via Brevo (BREVO_API_KEY).
// Aucune donnée client n'est stockée dans le dépôt : tout est dans la base.

import express from 'express';
import pg from 'pg';
import crypto from 'node:crypto';

const {
  DATABASE_URL,
  SESSION_SECRET,                     // clé de signature des sessions (générée par Render)
  BREVO_API_KEY: BREVO_RAW,           // clé API Brevo (saisie dans Render, jamais dans le code)
  ADMIN_EMAILS = 'riingo.group@gmail.com',
  FRONT_URL = 'https://riingo.fr',
  ALLOWED_ORIGINS = 'https://riingo.fr,https://www.riingo.fr,https://janasorten.github.io',
  MAIL_FROM = 'contact@riingo.fr',
  MAIL_FROM_NAME = 'Riingo',
  MAIL_REPLY_TO = 'riingo.group@gmail.com',
  PORT = 10000
} = process.env;

if (!DATABASE_URL || !SESSION_SECRET) {
  console.error('DATABASE_URL et SESSION_SECRET sont obligatoires.');
  process.exit(1);
}

const BREVO_API_KEY = (BREVO_RAW || '').trim().replace(/^["']|["']$/g, '');
console.log('Clé Brevo :', BREVO_API_KEY ? `présente, commence par « ${BREVO_API_KEY.slice(0, 8)} », ${BREVO_API_KEY.length} caractères` : 'absente');
const admins = ADMIN_EMAILS.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const origins = ALLOWED_ORIGINS.split(',').map(s => s.trim()).filter(Boolean);
const isAdmin = email => admins.includes(email);

pg.types.setTypeParser(1082, v => v); // dates « AAAA-MM-JJ » telles quelles, sans décalage horaire
const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  ssl: /localhost|127\.0\.0\.1/.test(DATABASE_URL) ? false : { rejectUnauthorized: false }
});
const q = (text, params) => pool.query(text, params);

/* ---------- Schéma ---------- */
async function migrate() {
  await q(`
    create table if not exists clients (
      id text primary key,
      nom text not null,
      contact_nom text,
      contact_email text,
      contrat_debut date,
      contrat_fin date,
      contrat_statut text default 'en_cours',
      maj timestamptz default now()
    );
    create table if not exists acces (
      email text primary key,
      client_id text not null references clients(id) on delete cascade
    );
    create table if not exists appareils (
      id text primary key,
      client_id text references clients(id) on delete set null,
      designation text not null,
      categorie text,
      etat text,
      utilisateur text,
      num_serie text,
      debut text,
      fin text,
      statut text default 'en_location',
      loyer_net_ht numeric(10,2) default 0,
      offert boolean default false,
      maj timestamptz default now()
    );
    create table if not exists factures (
      id text primary key,
      client_id text not null references clients(id) on delete cascade,
      numero text not null,
      periode text,
      date_emission date,
      total_ht numeric(10,2),
      total_ttc numeric(10,2)
    );
    create table if not exists demandes (
      id serial primary key,
      client_id text not null references clients(id) on delete cascade,
      email text,
      type text not null,
      appareil_id text,
      message text not null,
      statut text not null default 'nouvelle',
      cree_le timestamptz not null default now()
    );
    alter table demandes add column if not exists urgence text not null default 'normale';
    create table if not exists devis (
      id serial primary key,
      donnees jsonb not null,
      statut text not null default 'nouveau',
      cree_le timestamptz not null default now()
    );
    create table if not exists jetons (
      hash text primary key,
      email text not null,
      expire timestamptz not null
    );
  `);
}

/* ---------- Sessions signées (sans dépendance) ---------- */
const b64 = s => Buffer.from(s).toString('base64url');
const sign = data => crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
function makeSession(email) {
  const body = b64(JSON.stringify({ email, exp: Date.now() + 30 * 24 * 3600 * 1000 }));
  return body + '.' + sign(body);
}
function readSession(tok) {
  if (!tok || typeof tok !== 'string' || !tok.includes('.')) return null;
  const [body, mac] = tok.split('.');
  const good = sign(body);
  if (mac.length !== good.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return null;
  try { const p = JSON.parse(Buffer.from(body, 'base64url').toString()); return p.exp > Date.now() ? p : null; } catch { return null; }
}
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

/* ---------- Emails Brevo ---------- */
async function sendMail(to, subject, html, text) {
  if (!BREVO_API_KEY) { console.warn('BREVO_API_KEY absente : email non envoyé à', to); return false; }
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: MAIL_FROM, name: MAIL_FROM_NAME },
      replyTo: { email: MAIL_REPLY_TO },
      to: [{ email: to }],
      subject, htmlContent: html, textContent: text
    })
  });
  if (!r.ok) console.error('Brevo', r.status, await r.text());
  return r.ok;
}
const escH = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mailFrame = inner => `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1D1B16">
  <div style="background:#FBEEBA;padding:18px 24px;border-radius:12px 12px 0 0;font-weight:700;letter-spacing:.3em;color:#3B3110">RIINGO</div>
  <div style="border:1px solid #E9E3D2;border-top:0;padding:24px;border-radius:0 0 12px 12px">${inner}</div>
  <p style="font-size:12px;color:#6A6455;margin-top:12px">Riingo · location de matériel informatique · riingo.fr</p></div>`;

/* ---------- Données ---------- */
const num = v => (v === null || v === undefined ? 0 : Number(v));
async function espaceClient(clientId) {
  const [c, a, f, d] = await Promise.all([
    q('select * from clients where id=$1', [clientId]),
    q(`select * from appareils where client_id=$1 and statut='en_location' order by designation`, [clientId]),
    q('select * from factures where client_id=$1 order by date_emission desc nulls last, numero desc', [clientId]),
    q('select * from demandes where client_id=$1 order by cree_le desc', [clientId])
  ]);
  if (!c.rows[0]) return null;
  const k = c.rows[0];
  const iso = v => (v instanceof Date ? v.toISOString().slice(0, 10) : v);
  return {
    client: { id: k.id, nom: k.nom, contact_nom: k.contact_nom, contact_email: k.contact_email, contrat_debut: iso(k.contrat_debut), contrat_fin: iso(k.contrat_fin), contrat_statut: k.contrat_statut },
    appareils: a.rows.map(x => ({ id: x.id, designation: x.designation, categorie: x.categorie, etat: x.etat, utilisateur: x.utilisateur, num_serie: x.num_serie, debut: x.debut, fin: x.fin, loyer_net_ht: num(x.loyer_net_ht), offert: x.offert })),
    factures: f.rows.map(x => ({ numero: x.numero, periode: x.periode, date_emission: iso(x.date_emission), total_ht: num(x.total_ht), total_ttc: num(x.total_ttc) })),
    demandes: d.rows.map(x => ({ id: x.id, type: x.type, urgence: x.urgence, appareil_id: x.appareil_id, message: x.message, statut: x.statut, cree_le: x.cree_le, email: x.email }))
  };
}

/* ---------- Application ---------- */
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use((req, res, next) => {
  const o = req.headers.origin;
  if (o && origins.includes(o)) {
    res.set('Access-Control-Allow-Origin', o);
    res.set('Vary', 'Origin');
    res.set('Access-Control-Allow-Headers', 'content-type, authorization');
    res.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Limiteur très simple (par IP et par route), suffisant pour un petit site.
const hits = new Map();
const limit = (max, windowMs) => (req, res, next) => {
  const key = req.ip + req.path, now = Date.now();
  const h = (hits.get(key) || []).filter(t => now - t < windowMs);
  if (h.length >= max) return res.status(429).json({ erreur: 'Trop de tentatives. Réessayez dans quelques minutes.' });
  h.push(now); hits.set(key, h); next();
};

const auth = (req, res, next) => {
  const s = readSession((req.headers.authorization || '').replace(/^Bearer /, ''));
  if (!s) return res.status(401).json({ erreur: 'Session expirée. Reconnectez-vous.' });
  req.email = s.email; req.admin = isAdmin(s.email); next();
};
const adminOnly = (req, res, next) => (req.admin ? next() : res.status(403).json({ erreur: 'Accès réservé.' }));
const wrap = fn => (req, res) => fn(req, res).catch(e => { console.error(e); res.status(500).json({ erreur: 'Erreur serveur.' }); });

app.get('/', (req, res) => res.json({ service: 'riingo-api', ok: true, version: '2026-12-15' }));
app.get('/sante', wrap(async (req, res) => { await q('select 1'); res.json({ ok: true }); }));

// 1. Demande de lien de connexion
app.post('/auth/lien', limit(5, 15 * 60 * 1000), wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ erreur: 'Adresse email invalide.' });
  const known = isAdmin(email) || (await q('select 1 from acces where email=$1', [email])).rowCount > 0;
  if (known) {
    const jeton = crypto.randomBytes(32).toString('base64url');
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    await q('delete from jetons where expire < now()');
    await q(`delete from jetons where hash like 'code:' || $1 || ':%'`, [email]);
    await q(`insert into jetons(hash,email,expire) values($1,$2,now() + interval '20 minutes'),($3,$2,now() + interval '20 minutes')`, [sha(jeton), email, 'code:' + email + ':' + sha(code)]);
    const link = `${FRONT_URL}/#compte?jeton=${jeton}`;
    await sendMail(email, `Votre accès à votre espace Riingo — code ${code}`,
      mailFrame(`<p>Bonjour,</p><p>Voici votre lien pour accéder à votre espace Riingo. Il est valable 20 minutes et ne fonctionne qu'une fois.</p>
        <p style="margin:24px 0"><a href="${link}" style="background:#1D1B16;color:#FBEEBA;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:600">Accéder à mon espace</a></p>
        <p>Vous pouvez aussi saisir ce code sur la page de connexion :</p>
        <p style="font-size:28px;font-weight:700;letter-spacing:.3em;margin:8px 0 20px">${code}</p>
        <p style="font-size:13px;color:#6A6455">Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>`),
      `Votre lien de connexion Riingo (valable 20 minutes) : ${link}\nOu saisissez ce code : ${code}`);
  }
  // Même réponse dans tous les cas : on ne révèle pas quelles adresses ont un compte.
  res.json({ ok: true });
}));

// 2. Échange du lien contre une session
app.post('/auth/verifier', limit(10, 15 * 60 * 1000), wrap(async (req, res) => {
  const jeton = String(req.body.jeton || '');
  const r = await q('delete from jetons where hash=$1 and expire > now() returning email', [sha(jeton)]);
  if (!r.rowCount) return res.status(400).json({ erreur: 'Ce lien a expiré ou a déjà été utilisé. Demandez-en un nouveau.' });
  res.json({ session: makeSession(r.rows[0].email), email: r.rows[0].email });
}));

// 2 bis. Connexion par code à 6 chiffres
const codeFails = new Map();
app.post('/auth/code', limit(10, 15 * 60 * 1000), wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const code = String(req.body.code || '').replace(/\D/g, '');
  if ((codeFails.get(email) || 0) >= 5) {
    await q(`delete from jetons where hash like 'code:' || $1 || ':%'`, [email]);
    codeFails.delete(email);
    return res.status(400).json({ erreur: 'Trop d\'essais. Demandez un nouveau code.' });
  }
  const r = await q(`delete from jetons where hash=$1 and expire > now() returning email`, ['code:' + email + ':' + sha(code)]);
  if (!r.rowCount) { codeFails.set(email, (codeFails.get(email) || 0) + 1); return res.status(400).json({ erreur: 'Code incorrect ou expiré.' }); }
  codeFails.delete(email);
  res.json({ session: makeSession(email), email });
}));

// 3. Données de l'espace (client : le sien ; admin : tous)
app.get('/espace', auth, wrap(async (req, res) => {
  const ids = req.admin
    ? (await q('select id from clients order by nom')).rows.map(r => r.id)
    : (await q('select client_id from acces where email=$1', [req.email])).rows.map(r => r.client_id);
  const comptes = {};
  for (const id of ids) { const e = await espaceClient(id); if (e) comptes[id] = e; }
  const out = { email: req.email, admin: req.admin, comptes };
  if (req.admin) {
    out.devis = (await q('select * from devis order by cree_le desc limit 200')).rows;
    out.stock = (await q(`select id, designation, etat, num_serie, statut from appareils where client_id is null or statut <> 'en_location' order by statut, designation`)).rows;
  }
  res.json(out);
}));

// 4. Nouvelle demande d'un client (panne, ajout, renouvellement, autre)
app.post('/demandes', auth, limit(20, 60 * 60 * 1000), wrap(async (req, res) => {
  const { client_id, type, appareil_id, message } = req.body || {};
  const urgence = req.body && req.body.urgence === 'urgente' ? 'urgente' : 'normale';
  const ok = req.admin || (await q('select 1 from acces where email=$1 and client_id=$2', [req.email, client_id])).rowCount;
  if (!ok) return res.status(403).json({ erreur: 'Accès refusé.' });
  if (!['panne', 'casse', 'vol', 'perte', 'ajout', 'renouvellement', 'restitution', 'autre'].includes(type) || !String(message || '').trim()) return res.status(400).json({ erreur: 'Demande incomplète.' });
  const r = await q('insert into demandes(client_id,email,type,appareil_id,message,urgence) values($1,$2,$3,$4,$5,$6) returning *', [client_id, req.email, type, appareil_id || null, String(message).trim().slice(0, 4000), urgence]);
  const c = (await q('select nom from clients where id=$1', [client_id])).rows[0];
  const dev = appareil_id ? (await q('select designation, utilisateur from appareils where id=$1', [appareil_id])).rows[0] : null;
  for (const a of admins) {
    await sendMail(a, `${urgence === 'urgente' ? '[URGENT] ' : ''}Nouvelle demande (${type}) — ${c ? c.nom : client_id}`,
      mailFrame(`<p><b>${escH(c ? c.nom : client_id)}</b> · ${escH(req.email)}</p><p>Type : ${escH(type)}${dev ? `<br>Appareil : ${escH(dev.designation)} (${escH(dev.utilisateur || '')})` : ''}</p><p style="white-space:pre-wrap">${escH(message)}</p><p><a href="${FRONT_URL}/#compte">Ouvrir l'administration</a></p>`),
      `${c ? c.nom : client_id} · ${req.email}\nType : ${type}\n${message}`);
  }
  res.json(r.rows[0]);
}));

// 5. Admin : statut d'une demande
app.patch('/admin/demandes/:id', auth, adminOnly, wrap(async (req, res) => {
  const statut = req.body.statut === 'traitee' ? 'traitee' : 'nouvelle';
  await q('update demandes set statut=$1 where id=$2', [statut, req.params.id]);
  res.json({ ok: true });
}));

// 6. Admin : statut d'une demande de devis
app.patch('/admin/devis/:id', auth, adminOnly, wrap(async (req, res) => {
  const statut = ['nouveau', 'devis_envoye', 'signe', 'perdu'].includes(req.body.statut) ? req.body.statut : 'nouveau';
  await q('update devis set statut=$1 where id=$2', [statut, req.params.id]);
  res.json({ ok: true });
}));

// 7. Admin : import des données du parc (fichier JSON fourni par Claude)
app.post('/admin/import', auth, adminOnly, wrap(async (req, res) => {
  const d = req.body || {};
  const c = await pool.connect();
  try {
    await c.query('begin');
    for (const k of d.clients || []) {
      await c.query(`insert into clients(id,nom,contact_nom,contact_email,contrat_debut,contrat_fin,contrat_statut,maj) values($1,$2,$3,$4,$5,$6,$7,now())
        on conflict(id) do update set nom=$2,contact_nom=$3,contact_email=$4,contrat_debut=$5,contrat_fin=$6,contrat_statut=$7,maj=now()`,
        [k.id, k.nom, k.contact_nom || null, k.contact_email || null, k.contrat_debut || null, k.contrat_fin || null, k.contrat_statut || 'en_cours']);
    }
    for (const a of d.acces || []) {
      await c.query('insert into acces(email,client_id) values($1,$2) on conflict(email) do update set client_id=$2', [a.email.toLowerCase(), a.client_id]);
    }
    for (const x of d.appareils || []) {
      await c.query(`insert into appareils(id,client_id,designation,categorie,etat,utilisateur,num_serie,debut,fin,statut,loyer_net_ht,offert,maj)
        values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,now())
        on conflict(id) do update set client_id=$2,designation=$3,categorie=$4,etat=$5,utilisateur=$6,num_serie=$7,debut=$8,fin=$9,statut=$10,loyer_net_ht=$11,offert=$12,maj=now()`,
        [x.id, x.client_id || null, x.designation, x.categorie || null, x.etat || null, x.utilisateur || null, x.num_serie || null, x.debut || null, x.fin || null, x.statut || 'en_location', x.loyer_net_ht || 0, !!x.offert]);
    }
    for (const f of d.factures || []) {
      await c.query(`insert into factures(id,client_id,numero,periode,date_emission,total_ht,total_ttc) values($1,$2,$3,$4,$5,$6,$7)
        on conflict(id) do update set client_id=$2,numero=$3,periode=$4,date_emission=$5,total_ht=$6,total_ttc=$7`,
        [f.id, f.client_id, f.numero, f.periode || null, f.date_emission || null, f.total_ht, f.total_ttc]);
    }
    await c.query('commit');
  } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); }
  res.json({ ok: true, clients: (d.clients || []).length, appareils: (d.appareils || []).length, factures: (d.factures || []).length, acces: (d.acces || []).length });
}));

// 8. Admin : export complet (sauvegarde)
app.get('/admin/export', auth, adminOnly, wrap(async (req, res) => {
  const t = async n => (await q(`select * from ${n}`)).rows;
  res.json({ exporte_le: new Date().toISOString(), clients: await t('clients'), acces: await t('acces'), appareils: await t('appareils'), factures: await t('factures'), demandes: await t('demandes'), devis: await t('devis') });
}));

// 9. Public : demande de devis depuis le site (enregistrée + email à Riingo)
app.post('/devis', limit(5, 60 * 60 * 1000), wrap(async (req, res) => {
  const d = req.body || {};
  const c = d.contact || {};
  if (!c.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email) || !c.nom) return res.status(400).json({ erreur: 'Demande incomplète.' });
  if (d.website) return res.json({ ok: true }); // pot de miel anti-robots
  const r = await q('insert into devis(donnees) values($1) returning id', [d]);
  const texte = String(d.texte || '').slice(0, 8000);
  for (const a of admins) {
    await sendMail(a, `Demande de devis — ${(d.entreprise && d.entreprise.raison_sociale) || c.prenom + ' ' + c.nom}`,
      mailFrame(`<pre style="white-space:pre-wrap;font-family:inherit">${escH(texte)}</pre><p><a href="${FRONT_URL}/#compte">Ouvrir l'administration</a></p>`), texte);
  }
  res.json({ ok: true, id: r.rows[0].id });
}));

migrate()
  .then(() => app.listen(PORT, () => console.log('riingo-api prête sur le port', PORT)))
  .catch(e => { console.error('Migration impossible', e); process.exit(1); });
