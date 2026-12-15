/* Riingo — site vitrine orienté devis.
   Les contenus (textes, produits, prix) sont dans /content/*.json : ce fichier ne contient que l'affichage. */
(function () {
  'use strict';

  let SITE = null, CAT = null;
  const app = document.getElementById('app');

  /* ---------- Utilitaires ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const hasPrice = p => typeof p.prix_mensuel_ht === 'number';
  const byId = id => CAT.produits.find(p => p.id === id);
  const catName = id => (CAT.categories.find(c => c.id === id) || {}).nom || id;
  const fullName = p => p.nom.indexOf(p.marque) >= 0 ? p.nom : p.marque + ' ' + p.nom;
  const ETAT = { neuf: 'Neuf', reconditionne: 'Reconditionné' };
  const fill = v => v == null || v === '' ? '<span class="tbd">À compléter</span>' : esc(v);
  const duree = () => SITE.conditions.duree_reference_mois;

  const ICON = {
    laptop: '<svg viewBox="0 0 200 130" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"><rect x="38" y="14" width="124" height="82" rx="8" fill="var(--surface)"/><rect x="48" y="24" width="104" height="62" rx="3" fill="currentColor" fill-opacity=".08" stroke-width="3"/><path d="M14 104h172l-10 14H24z" fill="var(--surface)"/><path d="M84 104h32" stroke-width="4"/></svg>',
    phone: '<svg viewBox="0 0 120 170" fill="none" stroke="currentColor" stroke-width="5"><rect x="28" y="8" width="64" height="154" rx="14" fill="var(--surface)"/><rect x="36" y="24" width="48" height="118" rx="4" fill="currentColor" fill-opacity=".08" stroke-width="3"/><path d="M52 15h16" stroke-linecap="round"/></svg>',
    tablet: '<svg viewBox="0 0 180 150" fill="none" stroke="currentColor" stroke-width="5"><rect x="22" y="10" width="136" height="130" rx="12" fill="var(--surface)"/><rect x="34" y="22" width="112" height="100" rx="3" fill="currentColor" fill-opacity=".08" stroke-width="3"/><circle cx="90" cy="131" r="4"/></svg>',
    screen: '<svg viewBox="0 0 200 150" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"><rect x="16" y="12" width="168" height="100" rx="8" fill="var(--surface)"/><rect x="26" y="22" width="148" height="80" rx="3" fill="currentColor" fill-opacity=".08" stroke-width="3"/><path d="M92 112v18M64 136h72" stroke-linecap="round"/></svg>',
    dock: '<svg viewBox="0 0 200 120" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"><rect x="30" y="40" width="140" height="50" rx="12" fill="var(--surface)"/><path d="M52 65h14M78 65h14M104 65h10M126 65h10" stroke-linecap="round"/><path d="M100 40V18" stroke-linecap="round"/></svg>',
    keyboard: '<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"><rect x="10" y="30" width="150" height="62" rx="8" fill="var(--surface)"/><path d="M26 50h8M44 50h8M62 50h8M80 50h8M98 50h8M116 50h8M134 50h8M40 72h90" stroke-linecap="round"/><rect x="176" y="34" width="34" height="54" rx="17" fill="var(--surface)"/><path d="M193 40v14" stroke-linecap="round"/></svg>',
    headset: '<svg viewBox="0 0 160 150" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M30 90V74a50 50 0 0 1 100 0v16"/><rect x="20" y="84" width="26" height="44" rx="10" fill="var(--surface)"/><rect x="114" y="84" width="26" height="44" rx="10" fill="var(--surface)"/><path d="M127 128c0 10-14 14-36 14"/></svg>',
    cash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 0 0 5.3-5.3l-2.5 2.5-2.5-.5-.5-2.5z"/></svg>',
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };
  const visual = (p, cls) => p.image
    ? `<img src="${esc(p.image)}" alt="${esc(fullName(p))}" loading="lazy">${p.image_type === 'illustration' ? '<span class="ph-note">Illustration</span>' : ''}`
    : `${ICON[p.icone] || ICON.laptop}<span class="ph-note">Visuel à venir</span>`;

  /* ---------- Panier de devis ---------- */
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem('riingo-devis') || '[]') || []; } catch (e) { cart = []; }
  const save = () => { try { localStorage.setItem('riingo-devis', JSON.stringify(cart)); } catch (e) {} updateCount(); };
  function addToCart(id, q) {
    q = q || 1;
    const l = cart.find(c => c.id === id);
    if (l) l.q += q; else cart.push({ id, q, config: '' });
    save();
  }
  const cartQty = () => cart.reduce((s, c) => s + c.q, 0);
  const cartPriced = () => cart.length && cart.every(c => byId(c.id) && hasPrice(byId(c.id)));
  const cartTotal = () => cart.reduce((s, c) => s + (byId(c.id).prix_mensuel_ht || 0) * c.q, 0);
  function updateCount() { document.querySelectorAll('[data-count]').forEach(e => e.textContent = cartQty()); }

  let toastT;
  function toast(html) {
    const t = document.getElementById('toast');
    t.innerHTML = html; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200);
  }

  /* ---------- Fragments ---------- */
  function priceHTML(p, big) {
    if (!hasPrice(p)) return `<div class="price"><span class="amt ${big ? 'amt-lg' : ''}">Sur devis</span></div><div class="price-sub">Loyer mensuel HT indiqué dans votre devis</div>`;
    const v = p.prix_mensuel_ht;
    return `<div class="price"><span class="amt num ${big ? 'amt-lg' : ''}">${fmt(v).replace(' €', '')}</span><span class="unit">€ HT/mois</span></div><div class="price-sub num">soit ${fmt(v * 1.2)} TTC · ${duree()} mois</div>`;
  }
  const etatBadge = p => `<span class="badge ${p.etat === 'reconditionne' ? 'refurb' : ''}">${ETAT[p.etat]}</span>`;
  function cardHTML(p) {
    return `<article class="card">
      <a class="vis" href="#produit-${p.id}" aria-label="Voir ${esc(p.nom)}">${visual(p)}${etatBadge(p)}</a>
      <div class="body">
        <p class="brandline">${esc(p.marque)}</p>
        <h3>${esc(p.nom)}</h3>
        <p class="use">${esc(p.configuration)} · ${esc(p.usage)}</p>
        ${priceHTML(p)}
        <div class="actions"><button class="btn btn-primary btn-sm" data-add="${p.id}">Ajouter au devis</button><a class="btn-link" href="#produit-${p.id}">Voir la fiche</a></div>
      </div></article>`;
  }
  function packHTML(k) {
    const items = k.contenu.map(x => [byId(x.produit), x.quantite]).filter(([p]) => p);
    const priced = items.every(([p]) => hasPrice(p));
    const tot = items.reduce((s, [p, q]) => s + (p.prix_mensuel_ht || 0) * q, 0);
    return `<article class="pack ${k.mis_en_avant ? 'feat' : ''}">
      ${k.image ? `<div class="pack-vis"><img src="${esc(k.image)}" alt="" loading="lazy"><span class="ph-note">Illustration</span></div>` : ''}
      <div><p class="eyebrow">${k.mis_en_avant ? 'Le plus demandé' : 'Pack'}</p><h3 class="mt8" style="font-size:1.4rem">${esc(k.nom)}</h3><p class="who mt8">${esc(k.pour)}</p></div>
      <ul>${items.map(([p, q]) => `<li><a class="pack-item" href="#produit-${p.id}">${q > 1 ? q + ' × ' : ''}${esc(fullName(p))}</a><span class="hint">${ETAT[p.etat]}</span></li>`).join('')}</ul>
      <div class="foot"><div>${priced ? priceHTML({ prix_mensuel_ht: tot }) : '<div class="price"><span class="amt">Sur devis</span></div>'}</div><button class="btn btn-primary btn-sm" data-pack="${k.id}">Ajouter ce pack</button></div>
    </article>`;
  }
  const head = (eyebrow, title, lead) => `<div class="wrap page-head"><p class="eyebrow">${eyebrow}</p><h1 class="mt8 h1-page">${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div>`;
  const bandHTML = (t, s) => `<section class="block"><div class="wrap"><div class="band"><div><h2>${t || 'Parlons de votre équipement'}</h2><p>${s || 'Composez votre sélection et recevez une proposition adaptée à votre entreprise.'}</p></div><div style="display:flex;gap:12px;flex-wrap:wrap"><a class="btn btn-primary" href="#devis">Demander un devis</a><a class="btn btn-secondary on-dark" href="#catalogue">Voir le catalogue</a></div></div></div></section>`;
  const emailHTML = () => `<span class="copyline"><span class="sel">${esc(SITE.entreprise.email)}</span><button class="btn-link" data-copy="${esc(SITE.entreprise.email)}">Copier</button></span>`;
  const refsHTML = () => `<div class="refs" aria-label="Références clients">${SITE.references.map(r => r.logo ? `<img src="${esc(r.logo)}" alt="${esc(r.nom)}">` : `<span>${esc(r.nom)}</span>`).join('')}</div>`;

  const atoutsHTML = () => `<div class="inc">
    <div><span class="ico">${ICON.cash}</span><b>Un loyer mensuel</b><p>Vous louez le matériel au lieu de l'acheter. Le loyer est prélevé chaque mois par SEPA.</p></div>
    <div><span class="ico">${ICON.list}</span><b>Une gamme courte</b><p>Des appareils récents choisis pour un usage professionnel, en neuf ou en reconditionné.</p></div>
    <div><span class="ico">${ICON.wrench}</span><b>Un suivi en cas de panne</b><p>Nous organisons le diagnostic et la réparation avec ${esc(SITE.sav.partenaire_affiche)}.</p></div>
    <div><span class="ico">${ICON.swap}</span><b>Une fin de contrat simple</b><p>Vous restituez le matériel, vous passez à des modèles plus récents ou vous nous demandez une proposition de rachat.</p></div>
  </div>`;
  const stepsHTML = () => `<div class="steps">
    <div class="step"><h3>Vous composez votre demande</h3><p>Ajoutez des appareils ou un pack à votre devis, ou décrivez simplement votre besoin.</p></div>
    <div class="step"><h3>Riingo étudie votre dossier</h3><p>Nous vérifions votre besoin et votre dossier, puis nous vous adressons un devis.</p></div>
    <div class="step"><h3>Vous signez le contrat</h3><p>Contrat de location et mandat de prélèvement SEPA, puis livraison du matériel.</p></div>
    <div class="step"><h3>Fin de contrat</h3><p>Vous restituez le matériel, vous le renouvelez par des modèles plus récents ou vous nous demandez une proposition de rachat.</p></div>
  </div>`;

  /* ---------- Vues ---------- */
  const V = {};

  V.accueil = () => {
    const vedettes = ['macbook-air-13-m5', 'thinkpad-e14-gen7', 'iphone-17e'].map(byId).filter(Boolean);
    return `<section class="hero"><div class="wrap">
      <div>
        <p class="eyebrow on-pine">Location de matériel informatique pour les entreprises</p>
        <h1 class="mt16">Équipez votre équipe, payez un loyer mensuel.</h1>
        <p class="lead">Smartphones, ordinateurs, tablettes, écrans et accessoires : Riingo vous loue le matériel dont votre équipe a besoin, avec un suivi en cas de panne et une fin de contrat simple.</p>
        <div class="hero-ctas"><a class="btn btn-primary" href="#devis">Demander un devis</a><a class="btn btn-secondary" href="#catalogue">Voir le catalogue</a></div>
        <div class="proof"><span>Neuf ou reconditionné</span><span>Prélèvement SEPA mensuel</span><span>Devis sous 48 h, sans engagement</span></div>
      </div>
      <div class="ticket" aria-label="Exemple de demande">
        <p class="eyebrow">Exemple de demande · Poste nomade</p>
        ${(CAT.packs.find(k => k.id === 'nomade') || CAT.packs[0]).contenu.map(({ produit: id, quantite: q }) => { const p = byId(id); return `<div class="row"><span>${esc(p.nom)} <small>${ETAT[p.etat].toLowerCase()}</small></span><span class="num">× ${q}</span></div>`; }).join('')}
        <div class="row"><span>Durée</span><span class="num">${duree()} mois</span></div>
        <div class="tot"><span>Loyer mensuel HT</span><strong>Sur devis</strong></div>
        <small>Proposition personnalisée après étude de votre demande</small>
      </div>
    </div></section>

    <section class="block" style="padding-top:56px"><div class="wrap">${atoutsHTML()}</div></section>

    <section class="block"><div class="wrap">
      <div class="sec-head"><div><p class="eyebrow">Catalogue</p><h2 class="mt8">Une sélection d'appareils récents</h2><p>Chaque appareil indique s'il est neuf ou reconditionné.</p></div><a class="btn btn-secondary btn-sm" href="#catalogue">Tout le catalogue</a></div>
      <div class="grid">${vedettes.map(cardHTML).join('')}</div>
    </div></section>

    <section class="block"><div class="wrap">
      <div class="sec-head"><div><p class="eyebrow">Packs</p><h2 class="mt8">Un poste complet en un clic</h2><p>Ajoutez un pack à votre devis puis ajustez les quantités.</p></div><a class="btn btn-secondary btn-sm" href="#packs">Tous les packs</a></div>
      <div class="packs">${CAT.packs.slice(0, 2).map(packHTML).join('')}</div>
    </div></section>

    <section class="block"><div class="wrap">
      <div class="sec-head"><div><p class="eyebrow">Comment ça marche</p><h2 class="mt8">De la demande à la livraison</h2></div><a class="btn-link" href="#fonctionnement">En savoir plus</a></div>
      ${stepsHTML()}
    </div></section>

    <section class="block"><div class="wrap">
      <p class="eyebrow">Ils louent leur matériel avec Riingo</p>
      ${refsHTML()}
    </div></section>
    ${bandHTML()}`;
  };

  let filt = { cat: 'all', etat: 'all' };
  V.catalogue = () => {
    const list = CAT.produits.filter(p => (filt.cat === 'all' || p.categorie === filt.cat) && (filt.etat === 'all' || p.etat === filt.etat));
    const chip = (k, v, l) => `<button class="chip" data-f="${k}" data-v="${v}" aria-pressed="${filt[k] === v}">${l}</button>`;
    return `${head('Catalogue', 'Matériel pour les professionnels', `Loyers sur devis, pour des contrats de 12, 24 ou 36 mois. Chaque fiche précise si l'appareil est neuf ou reconditionné.`)}
    <div class="wrap">
      <div class="filters" role="group" aria-label="Filtres">
        ${chip('cat', 'all', 'Tout')}${CAT.categories.map(c => chip('cat', c.id, c.nom)).join('')}
        <span class="sep" aria-hidden="true"></span>
        ${chip('etat', 'all', 'Neuf et reconditionné')}${chip('etat', 'neuf', 'Neuf')}${chip('etat', 'reconditionne', 'Reconditionné')}
      </div>
      <div class="grid">${list.map(cardHTML).join('') || '<div class="empty">Aucun appareil pour ces filtres.</div>'}</div>
      <div class="panel mt24 row-between"><div><h3>Vous ne trouvez pas votre appareil ?</h3><p class="hint mt8">Décrivez-le dans votre demande de devis : nous étudions les autres modèles au cas par cas.</p></div><a class="btn btn-secondary btn-sm" href="#devis">Faire une demande sur mesure</a></div>
    </div><div style="height:56px"></div>`;
  };

  const ppQty = {};
  V.produit = id => {
    const p = byId(id); if (!p) return V.catalogue();
    const q = ppQty[id] || 1;
    const similaires = CAT.produits.filter(x => x.categorie === p.categorie && x.id !== p.id).slice(0, 3);
    return `<div class="wrap pp">
      <div><div class="crumb"><a href="#catalogue">Catalogue</a> / ${esc(catName(p.categorie))}</div><div class="vis">${visual(p)}</div></div>
      <div>
        <p class="eyebrow">${esc(p.marque)} · ${esc(catName(p.categorie))}</p>
        <h1 class="mt8 h1-page">${esc(p.nom)}</h1>
        <p class="lead mt16">${esc(p.usage)}.</p>
        <div class="pricebox">
          <div>${etatBadge(p)}</div>
          ${priceHTML(p, true)}
          <dl class="kv"><dt>Configuration</dt><dd>${esc(p.configuration)}</dd><dt>Durée</dt><dd>12, 24 ou 36 mois</dd><dt>Paiement</dt><dd>${esc(SITE.conditions.paiement)}</dd></dl>
          <div class="row-wrap">
            <div class="qty"><button data-q="-1" aria-label="Retirer un">−</button><input id="ppq" type="text" inputmode="numeric" value="${q}" aria-label="Quantité"><button data-q="1" aria-label="Ajouter un">+</button></div>
            <button class="btn btn-primary" data-add-pp="${p.id}">Ajouter au devis</button>
          </div>
          <p class="hint">${p.etat === 'reconditionne' ? 'Reconditionné : appareil contrôlé et remis en état avant sa location.' : 'Neuf : appareil livré neuf.'}</p>
        </div>
        <h3 class="mt24">Caractéristiques</h3>
        <dl class="kv mt16">${p.caracteristiques.map(x => `<dt>${esc(x.libelle)}</dt><dd>${esc(x.valeur)}</dd>`).join('')}</dl>
        <h3 class="mt24">Avec votre location</h3>
        <ul class="incl-list mt16">
          <li><div>Suivi en cas de panne <span>· diagnostic et réparation avec notre atelier partenaire, selon votre contrat</span></div></li>
          <li><div>En fin de contrat <span>· restitution, renouvellement ou proposition de rachat</span></div></li>
          ${SITE.assurance.disponible ? `<li class="opt"><div>Assurance casse et vol <span>· en option</span></div></li>` : ''}
        </ul>
        <p class="hint mt16"><a href="#services">Panne, casse, vol : ce qui est prévu</a></p>
      </div>
    </div>
    ${similaires.length ? `<section class="block" style="padding-top:0"><div class="wrap"><div class="sec-head"><div><h2>Dans la même catégorie</h2></div></div><div class="grid">${similaires.map(cardHTML).join('')}</div></div></section>` : ''}`;
  };

  V.packs = () => `${head('Packs', 'Des postes complets, prêts à l\'emploi', 'Chaque pack regroupe les appareils d\'un poste type. Vous ajustez les quantités et la configuration dans votre devis.')}
    <div class="wrap"><div class="packs">${CAT.packs.map(packHTML).join('')}</div></div>${bandHTML('Un besoin différent ?', 'Décrivez votre équipe, nous vous proposons une composition adaptée.')}`;

  V.fonctionnement = () => `${head('Comment ça marche', 'Louer votre matériel en 4 étapes', 'La location remplace un achat par un loyer mensuel. Riingo reste propriétaire du matériel et vous accompagne pendant toute la durée du contrat.')}
    <div class="wrap">${stepsHTML()}</div>
    <section class="block" style="padding-top:56px"><div class="wrap"><div class="sec-head"><div><p class="eyebrow">Louer ou acheter</p><h2 class="mt8">Ce qui change pour votre entreprise</h2></div></div>
    <div class="tbl-wrap"><table><thead><tr><th></th><th>Achat</th><th>Location Riingo</th></tr></thead><tbody>
      <tr><td><strong>Paiement</strong></td><td>Le prix du matériel en une fois</td><td>Un loyer mensuel prélevé par SEPA</td></tr>
      <tr><td><strong>En cas de panne</strong></td><td>À gérer vous-même</td><td>Nous organisons le diagnostic et la réparation, selon votre contrat</td></tr>
      <tr><td><strong>En fin de contrat</strong></td><td>Un matériel vieillissant à revendre ou stocker</td><td>Restitution, renouvellement par des modèles récents ou proposition de rachat</td></tr>
    </tbody></table></div>
    <p class="hint mt16">Le traitement comptable et fiscal des loyers dépend de votre situation : interrogez votre expert-comptable.</p>
    </div></section>${bandHTML()}`;

  V.services = () => `${head('Services', 'Panne, casse, vol : ce qui est prévu', 'Trois situations différentes, trois traitements différents. Les conditions exactes figurent dans votre contrat de location.')}
    <div class="wrap">
      <div class="cases">
        <div class="panel"><p class="eyebrow">Panne</p><h3 class="mt8">L'appareil ne fonctionne plus normalement</h3><p class="hint mt8">Vous nous contactez. Nous organisons le diagnostic puis la réparation avec ${esc(SITE.sav.partenaire_affiche)}. Selon la situation et les disponibilités, un appareil de remplacement peut vous être proposé pendant la réparation.</p></div>
        <div class="panel"><p class="eyebrow">Casse</p><h3 class="mt8">L'appareil a subi un choc, une chute ou un liquide</h3><p class="hint mt8">La casse accidentelle n'est pas une panne. Nous organisons la réparation ; sa prise en charge suit les conditions de votre contrat.</p></div>
        <div class="panel"><p class="eyebrow">Vol ou perte</p><h3 class="mt8">L'appareil a disparu</h3><p class="hint mt8">Vous nous prévenez rapidement et déposez plainte en cas de vol. Les suites, dont le remplacement éventuel, suivent les conditions de votre contrat.</p></div>
      </div>
      <div class="panel mt24"><h3>Assurance casse et vol</h3><p class="hint mt8">${SITE.assurance.disponible ? 'Une assurance casse et vol est proposée en option. Détails dans votre devis.' : 'Une option d\'assurance est en préparation. Elle n\'est pas encore disponible.'}</p></div>
      <div class="fgrid mt24" style="gap:20px">
        <div class="panel"><h3>Fin de contrat</h3><p class="hint mt8">${esc(SITE.conditions.fin_de_contrat)}. Les appareils restitués sont contrôlés et leurs données effacées.</p></div>
        <div class="panel"><h3>Résiliation anticipée</h3><p class="hint mt8">Elle est possible dans les conditions prévues au contrat, qui vous sont présentées avant toute signature.</p></div>
      </div>
    </div>${bandHTML()}`;

  V.faq = () => `${head('FAQ', 'Vos questions, nos réponses')}
    <div class="wrap"><div class="faq">${SITE.faq.map(({ question: q, reponse: a }, i) => `<details ${i === 0 ? 'open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></div>${bandHTML('Une autre question ?', 'Écrivez-nous ou posez-la dans votre demande de devis.')}`;

  V.contact = () => `${head('Contact', 'Écrivez-nous')}
    <div class="wrap"><div class="fgrid" style="gap:20px;padding-bottom:72px">
      <div class="panel"><h3>Par email</h3><p class="mt8">${emailHTML()}</p>${SITE.entreprise.telephone ? `<p class="mt8"><a href="tel:${esc(SITE.entreprise.telephone.replace(/\s/g, ''))}">${esc(SITE.entreprise.telephone)}</a></p>` : ''}</div>
      <div class="panel"><h3>Pour un devis</h3><p class="hint mt8">Le formulaire de devis nous transmet directement votre sélection et vos coordonnées.</p><a class="btn btn-primary btn-sm mt16" href="#devis">Demander un devis</a></div>
    </div></div>`;

  V['a-propos'] = () => `${head('À propos', 'Du matériel pour travailler, sans l\'acheter', 'Riingo loue du matériel informatique aux entreprises. Nous choisissons une gamme courte d\'appareils professionnels, en neuf ou en reconditionné, et nous suivons ce matériel pendant toute la durée du contrat.')}
    <div class="wrap"><p class="eyebrow">Ils louent leur matériel avec Riingo</p>${refsHTML()}</div>${bandHTML()}`;

  V['mentions-legales'] = () => {
    const e = SITE.entreprise, h = SITE.hebergeur;
    return `${head('Informations légales', 'Mentions légales')}
    <div class="wrap legal" style="padding-bottom:72px">
      <h3>Éditeur du site</h3>
      <dl class="kv"><dt>Dénomination</dt><dd>${fill(e.denomination)}</dd><dt>Forme juridique</dt><dd>${fill(e.forme_juridique)}</dd><dt>Capital social</dt><dd>${fill(e.capital_social)} (capital variable, minimum ${fill(e.capital_variable_minimum)})</dd>
      <dt>Siège social</dt><dd>${fill(e.adresse_siege)}</dd><dt>RCS</dt><dd>${fill(e.rcs)}</dd><dt>SIRET du siège</dt><dd>${fill(e.siret_siege)}</dd><dt>TVA intracommunautaire</dt><dd>${fill(e.tva_intracommunautaire)}</dd>
      <dt>Email</dt><dd>${fill(e.email)}</dd><dt>Téléphone</dt><dd>${fill(e.telephone)}</dd><dt>Responsable de la publication</dt><dd>${fill(e.responsable_publication)}</dd></dl>
      <h3>Hébergeur</h3>
      <dl class="kv"><dt>Nom</dt><dd>${fill(h.nom)}</dd><dt>Adresse</dt><dd>${fill(h.adresse)}</dd><dt>Téléphone</dt><dd>${fill(h.telephone)}</dd></dl>
    </div>`;
  };
  V.conditions = () => `${head('Informations légales', 'Conditions de location')}
    <div class="wrap legal" style="padding-bottom:72px"><p class="lead">Les conditions générales de location sont en cours de rédaction et seront publiées avant l'ouverture du service. Elles vous sont remises avec chaque devis.</p></div>`;
  V.donnees = () => `${head('Informations légales', 'Données personnelles')}
    <div class="wrap legal prose" style="padding-bottom:72px">
      <h3>Responsable du traitement</h3><p>${esc(SITE.entreprise.denomination)}, ${esc(SITE.entreprise.forme_juridique)}, ${esc(SITE.entreprise.rcs)}. Contact : ${esc(SITE.entreprise.email)}.</p>
      <h3>Demandes de devis</h3><p>Les informations saisies dans le formulaire de devis servent à étudier votre demande, vous adresser une proposition et préparer un éventuel contrat. Vous nous les envoyez par email depuis votre messagerie ; elles sont ensuite enregistrées dans notre outil interne de suivi des clients. Durée de conservation : ${fill(SITE.rgpd.conservation_prospects)}.</p>
      <h3>Espace client</h3><p>Pour les clients sous contrat, l'espace « Mon compte » présente les appareils loués, le contrat, les factures et les demandes. Ces informations, ainsi que l'adresse email de connexion et l'historique des demandes, sont conservées pendant la durée du contrat puis le temps des obligations légales (comptables notamment). La connexion se fait par lien ou code envoyé par email, sans mot de passe.</p>
      <h3>Sous-traitants</h3><p>Le site est hébergé par GitHub, Inc. (GitHub Pages). Les données de l'espace client sont hébergées par Render Services, Inc., sur des serveurs situés à Francfort (Allemagne). Les emails de connexion et de notification sont envoyés par Brevo (Sendinblue SAS, France). Lorsque vous saisissez un SIRET dans le formulaire de devis, il est vérifié auprès de l'API publique Recherche d'entreprises (data.gouv.fr) ; seul le numéro saisi lui est transmis. Ces prestataires agissent pour le compte de Riingo et uniquement pour ces finalités.</p>
      <h3>Informations commerciales</h3><p>Nous ne vous adressons nos actualités que si vous l'avez accepté en cochant la case prévue. Vous pouvez retirer cet accord à tout moment.</p>
      <h3>Vos droits</h3><p>Vous pouvez demander l'accès, la rectification ou la suppression de vos données en écrivant à ${esc(SITE.entreprise.email)}. Vous pouvez aussi saisir la CNIL.</p>
    </div>`;

  /* ---------- Devis ---------- */
  let step = 1, form = {}, sent = null, mailText = '', mailHref = '';
  function devisTexte(d) {
    const c = d.contact || {}, ent = d.entreprise || {};
    const lignes = (d.panier || []).map(l => `- ${l.quantite} × ${l.appareil} (${l.etat})${l.configuration_souhaitee ? ' — configuration souhaitée : ' + l.configuration_souhaitee : ''}`).join('\n');
    return ['Bonjour,', '', 'Je souhaite recevoir un devis de location pour :', lignes || '(à préciser)', '',
      `Durée souhaitée : ${d.duree_souhaitee}`, d.message ? `Précisions : ${d.message}` : '', '',
      `Entreprise : ${ent.raison_sociale || '-'}${ent.siret ? ' · SIRET ' + ent.siret : ''}`,
      ent.effectif ? `Effectif : ${ent.effectif}` : '', ent.secteur ? `Secteur : ${ent.secteur}` : '', '',
      `${c.prenom} ${c.nom}${c.fonction ? ' (' + c.fonction + ')' : ''}`, c.email, c.telephone || '', '',
      `J'accepte de recevoir les informations commerciales de Riingo : ${d.accord_informations_commerciales ? 'oui' : 'non'}`
    ].filter((x, i, arr) => !(x === '' && arr[i - 1] === '')).join('\n');
  }
  // SIRET : 14 chiffres + clé de Luhn (exception La Poste), puis recherche dans le répertoire public des entreprises
  const siretValide = s => {
    s = String(s || '').replace(/\s/g, '');
    if (!/^\d{14}$/.test(s)) return false;
    if (s.startsWith('356000000')) return s.split('').reduce((t, c) => t + +c, 0) % 5 === 0;
    let sum = 0;
    for (let i = 0; i < 14; i++) { let d = +s[13 - i]; if (i % 2) { d *= 2; if (d > 9) d -= 9; } sum += d; }
    return sum % 10 === 0;
  };
  let siretInfo = '';
  async function chercheSiret(s) {
    const box = () => document.getElementById('siretInfo');
    s = s.replace(/\s/g, '');
    if (!siretValide(s)) { siretInfo = ''; if (box()) box().textContent = ''; return; }
    siretInfo = 'Recherche de l\'entreprise…'; if (box()) box().textContent = siretInfo;
    try {
      const r = await fetch('https://recherche-entreprises.api.gouv.fr/search?q=' + s + '&page=1&per_page=1');
      const d = await r.json(); const x = d.results && d.results[0];
      const etab = x && (x.matching_etablissements || []).find(e => e.siret === s);
      if (!x || !etab) siretInfo = 'SIRET introuvable dans le répertoire des entreprises. Vérifiez-le ; vous pouvez tout de même continuer.';
      else {
        const ferme = x.etat_administratif === 'C' || etab.etat_administratif === 'F';
        siretInfo = (ferme ? '⚠ Établissement fermé : ' : '✓ ') + (x.nom_raison_sociale || x.nom_complet) + (etab.libelle_commune ? ' · ' + etab.libelle_commune : '');
        const soc = document.getElementById('f-societe');
        if (soc && !soc.value.trim()) { soc.value = x.nom_raison_sociale || x.nom_complet; form.societe = soc.value; }
      }
    } catch (e) { siretInfo = ''; }
    if (box()) box().textContent = siretInfo;
  }
  const F2 = [['societe', 'Raison sociale', 'text', true], ['siret', 'SIRET', 'text', false, '14 chiffres, si votre entreprise est déjà immatriculée'], ['effectif', 'Nombre de salariés', 'select', false, null, ['Indépendant / sans salarié', '1 à 5', '6 à 20', '21 à 50', 'Plus de 50']], ['secteur', 'Secteur d\'activité', 'text', false]];
  const F3 = [['prenom', 'Prénom', 'text', true], ['nom', 'Nom', 'text', true], ['email', 'Email professionnel', 'email', true], ['tel', 'Téléphone', 'tel', true], ['fonction', 'Fonction', 'select', false, null, ['Dirigeant', 'Finance', 'Office manager', 'Responsable informatique', 'Autre']]];
  const AUTO = { prenom: 'given-name', nom: 'family-name', email: 'email', tel: 'tel', societe: 'organization' };
  function fieldHTML([k, l, t, req, hint, opts]) {
    const v = esc(form[k] || '');
    const input = t === 'select'
      ? `<select id="f-${k}" name="${k}"><option value="">Choisir…</option>${opts.map(o => `<option ${form[k] === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`
      : `<input id="f-${k}" name="${k}" type="${t}" value="${v}" autocomplete="${AUTO[k] || 'off'}">`;
    const err = k === 'siret' ? 'Ce SIRET n\'est pas valide : vérifiez les 14 chiffres.' : k === 'email' ? 'Indiquez une adresse email valide.' : 'Ce champ est nécessaire pour étudier votre demande.';
    return `<div class="field" data-k="${k}"><label for="f-${k}">${l}${req ? '' : ' <span class="opt">(facultatif)</span>'}</label>${input}${hint ? `<span class="hint">${hint}</span>` : ''}${k === 'siret' ? `<span class="hint siret-info" id="siretInfo">${siretInfo}</span>` : ''}<span class="err">${err}</span></div>`;
  }
  function payload() {
    return {
      type: 'demande_de_devis',
      envoye_le: new Date().toISOString(),
      panier: cart.map(c => { const p = byId(c.id); return { id: p.id, appareil: fullName(p), etat: p.etat, configuration_catalogue: p.configuration, configuration_souhaitee: c.config || null, quantite: c.q, prix_affiche_mensuel_ht: hasPrice(p) ? p.prix_mensuel_ht : null }; }),
      total_affiche_mensuel_ht: cartPriced() ? Math.round(cartTotal() * 100) / 100 : null,
      duree_souhaitee: form.duree || SITE.devis.durees_proposees[0],
      message: form.message || null,
      entreprise: { raison_sociale: form.societe, siret: (form.siret || '').replace(/\s/g, ''), effectif: form.effectif || null, secteur: form.secteur || null },
      contact: { prenom: form.prenom, nom: form.nom, email: form.email, telephone: form.tel, fonction: form.fonction || null },
      accord_informations_commerciales: !!form.optin,
      page: location.href.split('#')[0]
    };
  }
  V.devis = () => {
    if (step === 4) {
      return `<div class="wrap"><div class="panel success" style="margin-block:56px 72px">
        <span class="ico">${ICON.check}</span>
        <h2>Plus qu'une étape : envoyez l'email</h2>
        <p class="lead" style="text-align:center">Votre messagerie s'est ouverte avec votre demande déjà rédigée, adressée à ${esc(SITE.devis.email_destinataire)}. Il vous suffit de l'envoyer : nous vous répondons sous 48 heures ouvrées.</p>
        <p class="hint" style="text-align:center">Rien ne s'est ouvert ? <a class="btn-link" href="${esc(mailHref)}">Réessayer</a>, ou copiez le texte ci-dessous et envoyez-le à ${esc(SITE.devis.email_destinataire)}.</p>
        <textarea class="mail-copy" id="mailCopy" readonly rows="10">${esc(mailText)}</textarea>
        <div class="row-wrap" style="justify-content:center"><button class="btn btn-secondary" data-mailcopy>Copier le texte</button><a class="btn btn-primary" href="#accueil">Retour à l'accueil</a></div>
        <p class="hint">Cette demande ne vous engage pas. La location ne commence qu'après validation de votre dossier et signature du contrat.</p></div></div>`;
    }
    const prog = ['Votre sélection', 'Votre entreprise', 'Vos coordonnées'].map((l, i) => `<div class="${i + 1 === step ? 'on' : i + 1 < step ? 'done' : ''}">${i + 1}. ${l}</div>`).join('');
    let body = '';
    if (step === 1) {
      body = `<h2 class="h2-form">Votre sélection</h2><p class="hint mt8">Ajustez les quantités et précisez une configuration si besoin.</p>
      <div class="mt16">${cart.length ? cart.map((c, i) => { const p = byId(c.id); if (!p) return ''; return `<div class="cart-line">
        <div class="cl-main"><span class="n">${esc(fullName(p))}</span><small>${ETAT[p.etat]} · ${esc(p.configuration)} · ${hasPrice(p) ? fmt(p.prix_mensuel_ht) + ' HT/mois' : 'sur devis'} · <button type="button" class="rm" data-rm="${i}">Retirer</button></small>
          <label class="sr" for="cfg-${i}">Configuration souhaitée pour ${esc(p.nom)}</label><input type="text" id="cfg-${i}" class="cfg" data-cfg="${i}" value="${esc(c.config)}" placeholder="Configuration souhaitée (facultatif) : couleur, mémoire, clavier…"></div>
        <div class="qty"><button type="button" data-cq="${i}" data-d="-1" aria-label="Moins">−</button><input type="text" value="${c.q}" aria-label="Quantité ${esc(p.nom)}" data-cqi="${i}" inputmode="numeric"><button type="button" data-cq="${i}" data-d="1" aria-label="Plus">+</button></div>
      </div>`; }).join('') : `<div class="empty">Votre sélection est vide. <a href="#catalogue">Parcourir le catalogue</a>, <a href="#packs">choisir un pack</a>, ou décrivez votre besoin ci-dessous.</div>`}</div>
      <div class="fgrid mt24">
        <div class="field"><label for="f-duree">Durée souhaitée</label><select id="f-duree" name="duree">${SITE.devis.durees_proposees.map(o => `<option ${form.duree === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>
        <div class="field full" data-k="message"><label for="f-message">Votre message <span class="opt">(facultatif si vous avez choisi des appareils)</span></label><textarea id="f-message" name="message" rows="3" placeholder="Ex. 3 écrans 27 pouces, un PC pour la comptabilité, livraison début janvier…">${esc(form.message || '')}</textarea><span class="err">Ajoutez au moins un appareil ou décrivez votre besoin.</span></div>
      </div>`;
    } else if (step === 2) {
      body = `<h2 class="h2-form">Votre entreprise</h2><p class="hint mt8">Ces informations permettent à Riingo d'étudier votre demande.</p><div class="fgrid mt16">${F2.map(fieldHTML).join('')}</div>`;
    } else {
      body = `<h2 class="h2-form">Vos coordonnées</h2><p class="hint mt8">Nous vous répondons par email.</p><div class="fgrid mt16">${F3.map(fieldHTML).join('')}</div>
      <p class="notice mt24">Vos informations servent uniquement à étudier cette demande et à vous adresser un devis. <a href="#donnees">En savoir plus sur vos données</a>.</p>
      <label class="check mt16"><input type="checkbox" id="f-optin" ${form.optin ? 'checked' : ''}> J'accepte de recevoir les actualités et offres de Riingo par email (facultatif).</label>
      <p class="hint mt16">L'envoi de ce formulaire est une demande de devis. Il ne vaut ni acceptation de votre dossier ni engagement de location.</p>
      <p class="err-global" id="sendErr" hidden></p>`;
    }
    return `<div class="wrap page-head" style="padding-bottom:20px"><p class="eyebrow">Demande de devis</p><h1 class="mt8 h1-page">Recevez une proposition adaptée</h1></div>
    <div class="wrap quote">
      <form class="panel" id="qform" novalidate><div class="progress">${prog}</div>${body}
        <div class="nav-row">${step > 1 ? '<button type="button" class="btn btn-secondary" data-back>Retour</button>' : '<span></span>'}<button type="submit" class="btn btn-primary" id="qsubmit">${step === 3 ? 'Envoyer ma demande' : 'Continuer'}</button></div>
      </form>
      <aside class="panel summary" aria-live="polite">
        <p class="eyebrow">Récapitulatif</p>
        ${cart.map(c => { const p = byId(c.id); return p ? `<div class="sum-line"><span>${c.q} × ${esc(p.nom)} <span class="hint">${ETAT[p.etat].toLowerCase()}</span></span><span class="num">${hasPrice(p) ? fmt(p.prix_mensuel_ht * c.q) : 'sur devis'}</span></div>` : ''; }).join('') || '<p class="hint">Aucun appareil pour l\'instant.</p>'}
        <div class="tot"><span>Loyer mensuel HT</span><b>${cartPriced() ? fmt(cartTotal()) : 'Sur devis'}</b></div>
        <p class="hint">${esc(form.duree || SITE.devis.durees_proposees[0])} · ${esc(SITE.conditions.paiement.toLowerCase())}</p>
        <ul class="incl-list" style="font-size:.9rem"><li><div>Demande gratuite et sans engagement</div></li><li><div>Étude de chaque dossier par Riingo</div></li><li><div>Réponse par email sous 48 h ouvrées</div></li></ul>
      </aside>
    </div>`;
  };


  /* ---------- Mon compte (API Riingo sur Render) ---------- */
  let loginEmail = '', session = null, compteData = null, compteErr = '', compteInfo = '', viewAs = null, compteLoading = false;
  try { session = localStorage.getItem('riingo-session'); } catch (e) {}
  const TYPES = [['panne', 'Signaler une panne'], ['casse', 'Déclarer une casse'], ['vol', 'Déclarer un vol'], ['perte', 'Déclarer une perte'], ['ajout', 'Demander un appareil'], ['renouvellement', 'Préparer un renouvellement'], ['restitution', 'Organiser une restitution'], ['autre', 'Autre demande']];
  const STATUT = { en_location: 'En location', en_stock: 'En stock', sav: 'En SAV', restitue: 'Restitué', vendu: 'Vendu', a_verifier: 'À vérifier' };
  const finProche = f => { if (!f) return false; const m = /^(\d{4})-(\d{2})/.exec(f); if (!m) return false; const fin = new Date(+m[1], +m[2], 0), now = new Date(); return (fin - now) / 864e5 <= 90; };
  let devFiltre = { qui: '', cat: '' };
  const TYPEL = Object.fromEntries(TYPES);
  const DEVIS_ST = [['nouveau', 'Nouveau'], ['devis_envoye', 'Devis envoyé'], ['signe', 'Signé'], ['perdu', 'Perdu']];
  const ymFr = s => { if (!s) return ''; const m = /^(\d{4})-(\d{2})/.exec(s); if (!m) return ''; return ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'][+m[2] - 1] + ' ' + m[1]; };
  const dFr = s => s ? new Date(String(s).length === 10 ? s + 'T12:00:00' : s).toLocaleDateString('fr-FR') : '';
  const compteActif = () => !!(SITE.compte && SITE.compte.actif && SITE.compte.api);
  const setSession = v => { session = v; try { v ? localStorage.setItem('riingo-session', v) : localStorage.removeItem('riingo-session'); } catch (e) {} };
  async function api(path, opts = {}) {
    const r = await fetch(SITE.compte.api + path, { ...opts, headers: { 'content-type': 'application/json', ...(session ? { authorization: 'Bearer ' + session } : {}), ...(opts.headers || {}) } });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { setSession(null); compteData = null; }
    if (!r.ok) throw new Error(j.erreur || 'Le serveur ne répond pas. Réessayez dans un instant.');
    return j;
  }
  async function loadCompte(force) {
    if (compteData && !force) return compteData;
    compteData = await api('/espace'); return compteData;
  }
  async function refreshCompte() {
    compteLoading = true; rerender();
    try { await loadCompte(true); compteErr = ''; } catch (err) { compteErr = err.message; }
    compteLoading = false; rerender();
  }
  const myKey = () => compteData && (compteData.admin ? viewAs : Object.keys(compteData.comptes)[0]);
  V.compte = () => {
    if (!compteActif()) return V.accueil();
    if (compteLoading) return `<div class="wrap"><div class="panel login"><p class="eyebrow">Mon compte</p><h1 class="h1-page" style="font-size:1.6rem">Connexion en cours…</h1><p class="hint">Le premier accès peut prendre jusqu'à une minute, le temps que le serveur démarre.</p></div></div>`;
    if (!session || !compteData) {
      return `<div class="wrap"><form class="panel login" id="loginForm" novalidate>
        <p class="eyebrow">Mon compte</p><h1 class="h1-page" style="font-size:1.9rem">Accédez à votre espace client</h1>
        <p class="hint">Saisissez l'adresse email professionnelle associée à votre contrat. Vous recevrez un lien de connexion, sans mot de passe.</p>
        <div class="field"><label for="f-login">Email professionnel</label><input id="f-login" type="email" autocomplete="email"></div>
        ${compteErr ? `<p class="err-global">${esc(compteErr)}</p>` : ''}
        ${compteInfo ? `<p class="notice">${esc(compteInfo)}</p>` : ''}
        <button class="btn btn-primary" type="submit" id="loginBtn">Recevoir mon lien de connexion</button>
      </form>
      ${loginEmail ? `<form class="panel login" id="codeForm" novalidate style="margin-top:16px">
        <p class="hint">Vous pouvez aussi saisir le code à 6 chiffres reçu par email.</p>
        <div class="field"><label for="f-code">Code reçu par email</label><input id="f-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456"></div>
        <button class="btn btn-secondary" type="submit" id="codeBtn">Valider le code</button>
      </form>` : ''}</div>`;
    }
    const D = compteData;
    if (D.admin && !viewAs) {
      const cs = Object.entries(D.comptes);
      const dem = cs.flatMap(([id, c]) => c.demandes.map(x => ({ ...x, client: c.client.nom, cid: id, dev: c.appareils.find(a => a.id === x.appareil_id) })));
      const open = dem.filter(x => x.statut !== 'traitee').length;
      return `<div class="wrap" style="display:grid;gap:24px;padding-block:28px 72px">
        <section class="acc-head"><div><p class="eyebrow on-pine">Espace Riingo · Administration</p><h1 class="h1-page mt8">Bonjour</h1><p class="mt8">${esc(D.email)}</p></div>
          <div class="row-wrap"><button class="btn btn-primary" data-refresh>Actualiser</button><button class="btn btn-secondary" data-export>Exporter (sauvegarde)</button><label class="btn btn-secondary" style="cursor:pointer">Importer des données<input type="file" accept="application/json" id="importFile" hidden></label></div></section>
        <section class="acc-kpis">
          <div class="acc-kpi"><p class="eyebrow">Clients</p><p class="v">${cs.length}</p></div>
          <div class="acc-kpi"><p class="eyebrow">Appareils en location</p><p class="v">${cs.reduce((s, [, c]) => s + c.appareils.length, 0)}</p></div>
          <div class="acc-kpi"><p class="eyebrow">Demandes à traiter</p><p class="v">${open}</p></div>
        </section>
        <section class="acc-kpis">
          ${['en_stock', 'sav', 'restitue'].map(s => `<div class="acc-kpi"><p class="eyebrow">${STATUT[s]}</p><p class="v">${(D.stock || []).filter(x => x.statut === s).length}</p></div>`).join('')}
        </section>
        ${(() => { const ech = cs.flatMap(([id, c]) => c.appareils.filter(a => finProche(a.fin)).map(a => ({ ...a, client: c.client.nom }))); return ech.length ? `<section class="panel"><div class="panel-head"><h2>Échéances à venir</h2><span class="hint">Fins de location dans les 3 prochains mois</span></div><div class="tbl-wrap"><table style="min-width:0"><thead><tr><th>Client</th><th>Appareil</th><th>Utilisateur</th><th>Fin prévue</th></tr></thead><tbody>${ech.map(a => `<tr><td>${esc(a.client)}</td><td>${esc(a.designation)}</td><td>${esc(a.utilisateur || '—')}</td><td>${ymFr(a.fin)}</td></tr>`).join('')}</tbody></table></div></section>` : ''; })()}
        <section class="panel"><div class="panel-head"><h2>Espaces clients</h2><span class="hint">Voir l'espace exactement comme le client le voit</span></div>
          ${cs.length ? `<div class="tbl-wrap"><table style="min-width:0"><thead><tr><th>Client</th><th>Contact</th><th class="r">Appareils</th><th class="r">Loyer HT</th><th></th></tr></thead><tbody>
          ${cs.map(([id, c]) => `<tr><td><b>${esc(c.client.nom)}</b></td><td>${esc(c.client.contact_nom || '')}<br><span class="hint">${esc(c.client.contact_email || '')}</span></td><td class="r">${c.appareils.length}</td><td class="r">${fmt(c.factures[0] ? c.factures[0].total_ht : c.appareils.reduce((s, x) => s + x.loyer_net_ht, 0))}</td><td class="r"><button class="btn btn-secondary btn-sm" data-viewas="${esc(id)}">Voir son espace</button></td></tr>`).join('')}
          </tbody></table></div>` : '<div class="empty">Aucun client pour l\'instant. Utilisez « Importer des données » avec le fichier préparé par Claude.</div>'}</section>
        <section class="panel"><div class="panel-head"><h2>Demandes des clients</h2></div>
          ${dem.length ? `<div style="display:grid;gap:10px">${dem.map(x => `<div class="req-line"><div><b>${x.urgence === 'urgente' ? '<span class="tag-urg">Urgent</span> ' : ''}${esc(x.client)} · ${esc(TYPEL[x.type] || x.type)}</b><small>${esc(x.message)}</small><small>${x.dev ? esc(x.dev.designation) + (x.dev.utilisateur ? ' · ' + esc(x.dev.utilisateur) : '') + ' · ' : ''}${esc(x.email || '')} · ${dFr(x.cree_le)}</small></div>
            ${x.statut === 'traitee' ? `<button class="btn-link" data-dem="${x.id}" data-st="nouvelle">Rouvrir</button>` : `<button class="btn btn-secondary btn-sm" data-dem="${x.id}" data-st="traitee">Marquer traitée</button>`}</div>`).join('')}</div>` : '<div class="empty">Aucune demande.</div>'}</section>
        ${D.devis && D.devis.length ? `<section class="panel"><div class="panel-head"><h2>Demandes de devis</h2></div><div style="display:grid;gap:10px">${D.devis.map(v => { const c = v.donnees.contact || {}, en = v.donnees.entreprise || {}; return `<div class="req-line"><div><b>${esc(en.raison_sociale || (c.prenom + ' ' + c.nom))}</b><small>${esc(c.email || '')} · ${esc(c.telephone || '')} · ${dFr(v.cree_le)}</small></div><select data-devis="${v.id}">${DEVIS_ST.map(([k, l]) => `<option value="${k}" ${v.statut === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`; }).join('')}</div></section>` : ''}
        ${D.stock && D.stock.length ? `<section class="panel"><div class="panel-head"><h2>Hors location (stock, SAV, restitués)</h2></div><div class="tbl-wrap"><table style="min-width:0"><thead><tr><th>Appareil</th><th>N° de série</th><th>Statut</th></tr></thead><tbody>${D.stock.map(x => `<tr><td>${esc(x.designation)}${x.etat ? ` <span class="hint">· ${x.etat === 'reconditionne' ? 'reconditionné' : 'neuf'}</span>` : ''}</td><td>${esc(x.num_serie || 'à relever')}</td><td>${STATUT[x.statut] || esc(x.statut)}</td></tr>`).join('')}</tbody></table></div></section>` : ''}
        ${compteErr ? `<p class="err-global">${esc(compteErr)}</p>` : ''}
        <p class="hint"><button class="btn-link" data-logout>Se déconnecter</button></p>
      </div>`;
    }
    const acc = D.comptes[myKey()];
    if (!acc) return `<div class="wrap"><div class="panel login"><p>Aucun espace client n'est associé à ce compte.</p><p class="hint"><button class="btn-link" data-logout>Se déconnecter</button></p></div></div>`;
    const k = acc.client, devs = acc.appareils.slice().sort((x, y) => (x.designation || '').localeCompare(y.designation || ''));
    const f0 = acc.factures[0], somme = devs.reduce((s, d) => s + d.loyer_net_ht, 0);
    return `<div class="wrap" style="display:grid;gap:24px;padding-block:28px 72px">
      ${D.admin ? `<div class="notice row-between"><span>Vous voyez l'espace de ${esc(k.nom)} tel que le client le voit.</span><button class="btn-link" data-viewas="">Revenir à l'administration</button></div>` : ''}
      <section class="acc-head"><div><p class="eyebrow on-pine">Mon compte</p><h1 class="h1-page mt8">${esc(k.nom)}</h1><p class="mt8">${esc(k.contact_nom || '')}${k.contact_email ? ' · ' + esc(k.contact_email) : ''}</p></div>
        <div class="row-wrap"><button class="btn btn-primary" data-areq="panne">Signaler une panne</button><button class="btn btn-secondary" data-areq="ajout">Demander un appareil</button><button class="btn btn-secondary" data-areq="renouvellement">Préparer un renouvellement</button></div></section>
      <section class="acc-kpis">
        <div class="acc-kpi"><p class="eyebrow">Appareils en location</p><p class="v">${devs.length}</p></div>
        <div class="acc-kpi"><p class="eyebrow">Loyer mensuel</p><p class="v">${fmt(f0 ? f0.total_ht : somme)}</p><p class="hint">HT${f0 ? ' · facture n° ' + esc(f0.numero) : ''}</p></div>
        <div class="acc-kpi"><p class="eyebrow">Contrat</p><p class="v" style="font-size:1.3rem">${k.contrat_statut === 'en_cours' ? 'En cours' : '—'}</p><p class="hint">${k.contrat_debut ? 'depuis le ' + dFr(k.contrat_debut) : ''}${k.contrat_fin ? ' · fin le ' + dFr(k.contrat_fin) : ''}</p></div>
      </section>
      <section class="panel"><div class="panel-head"><h2>Mes appareils</h2>
          <div class="row-wrap"><select data-dfilter="qui" aria-label="Filtrer par collaborateur"><option value="">Tous les collaborateurs</option>${[...new Set(devs.map(d => d.utilisateur || 'Non attribué'))].sort().map(u => `<option ${devFiltre.qui === u ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select>
          <select data-dfilter="cat" aria-label="Filtrer par type"><option value="">Tous les types</option>${[...new Set(devs.map(d => d.categorie).filter(Boolean))].sort().map(c => `<option ${devFiltre.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
          <button class="btn btn-secondary btn-sm" data-csv>Exporter (CSV)</button></div></div>
        <div class="acc-devs">${devs.filter(d => (!devFiltre.qui || (d.utilisateur || 'Non attribué') === devFiltre.qui) && (!devFiltre.cat || d.categorie === devFiltre.cat)).map(d => `<article class="dev-card"><span class="who">${esc(d.utilisateur || 'Non attribué')}</span><b>${esc(d.designation)}</b>
          <span class="meta">${d.etat === 'reconditionne' ? 'Reconditionné' : 'Neuf'}${d.debut ? ' · depuis ' + ymFr(d.debut) : ''}</span>
          <span class="meta">N° de série : ${d.num_serie ? esc(d.num_serie) : 'en cours de relevé'}</span>${d.fin ? `<span class="meta${finProche(d.fin) ? ' warn' : ''}">Fin de location prévue : ${ymFr(d.fin)}</span>` : ''}
          <div class="foot"><span class="num">${d.offert ? '<span class="tag-ok">Offert</span>' : fmt(d.loyer_net_ht) + ' HT/mois'}</span><button class="btn-link" data-areq="panne" data-adev="${esc(d.id)}">Signaler une panne</button></div></article>`).join('') || '<div class="empty">Aucun appareil en location.</div>'}</div>
      </section>
      <section class="acc-two">
        <div class="panel"><div class="panel-head"><h2>Mes factures</h2></div>
          ${acc.factures.length ? `<div class="tbl-wrap"><table style="min-width:0"><thead><tr><th>Facture</th><th>Période</th><th class="r">HT</th><th class="r">TTC</th></tr></thead><tbody>${acc.factures.map(f => `<tr><td>N° ${esc(f.numero)}</td><td>${ymFr(f.periode)}</td><td class="r">${fmt(f.total_ht)}</td><td class="r">${fmt(f.total_ttc)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Aucune facture.</div>'}
        </div>
        <div class="panel"><div class="panel-head"><h2>Mes demandes</h2></div>
          ${acc.demandes.length ? `<div style="display:grid;gap:10px">${acc.demandes.map(d => `<div class="req-line"><div><b>${d.urgence === 'urgente' ? '<span class="tag-urg">Urgent</span> ' : ''}${esc(TYPEL[d.type] || d.type)}</b><small>${esc(d.message)}</small><small>${dFr(d.cree_le)}</small></div><span class="${d.statut === 'traitee' ? 'tag-ok' : 'tag-wait'}">${d.statut === 'traitee' ? 'Traitée' : 'En cours'}</span></div>`).join('')}</div>` : '<div class="empty">Aucune demande pour le moment.</div>'}
        </div>
      </section>
      <p class="hint"><button class="btn-link" data-logout>Se déconnecter</button></p>
    </div>`;
  };
  function openAReq(type, dev) {
    const acc = compteData.comptes[myKey()];
    const host = document.createElement('div'); host.id = 'areq';
    host.innerHTML = `<div class="modal-bg" data-aclose></div><form class="modal" id="areqForm" role="dialog" aria-modal="true" aria-label="Nouvelle demande" novalidate>
      <h2 style="font-size:1.4rem">Nouvelle demande</h2>
      <div class="field"><label for="a-type">Type de demande</label><select id="a-type">${TYPES.map(([t, l]) => `<option value="${t}" ${t === type ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label for="a-dev">Appareil concerné</label><select id="a-dev"><option value="">Aucun en particulier</option>${acc.appareils.map(d => `<option value="${esc(d.id)}" ${d.id === dev ? 'selected' : ''}>${esc(d.designation)}${d.utilisateur ? ' · ' + esc(d.utilisateur) : ''}</option>`).join('')}</select></div>
      <div class="field"><label for="a-urg">Urgence</label><select id="a-urg"><option value="normale">Normale</option><option value="urgente">Urgente : le collaborateur ne peut plus travailler</option></select></div>
      <p class="hint" id="a-note"></p>
      <div class="field"><label for="a-msg">Votre message</label><textarea id="a-msg" rows="5" placeholder="Décrivez le problème ou votre besoin"></textarea></div>
      <p class="err-global" id="a-err" hidden></p>
      <div class="nav-row"><button type="button" class="btn btn-secondary" data-aclose>Annuler</button><button type="submit" class="btn btn-primary" id="a-send">Envoyer</button></div>
    </form>`;
    document.body.appendChild(host); document.getElementById('a-msg').focus();
  }
  const closeAReq = () => { const h = document.getElementById('areq'); if (h) h.remove(); };

  /* ---------- Routage ---------- */
  function route() {
    const h = ((location.hash || '#accueil').slice(1) || 'accueil').split('?')[0];
    let key = h, arg = null;
    if (h.indexOf('produit-') === 0) { key = 'produit'; arg = h.slice(8); }
    if (!V[key]) key = 'accueil';
    app.innerHTML = `<div class="view">${V[key](arg)}</div>`;
    const cur = key === 'produit' ? 'catalogue' : key;
    document.querySelectorAll('nav.main a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + cur ? 'page' : 'false'));
    document.getElementById('mainNav').classList.remove('open');
    document.getElementById('menuBtn').setAttribute('aria-expanded', 'false');
  }
  function rerender() { const y = window.scrollY; route(); window.scrollTo(0, y); }

  const clampQ = v => Math.max(0, Math.min(500, parseInt(v, 10) || 0));
  const curProduct = () => location.hash.slice(9);
  function collect() {
    const f = document.getElementById('qform'); if (!f) return;
    f.querySelectorAll('input[name],select[name],textarea[name]').forEach(i => form[i.name] = i.value.trim());
    f.querySelectorAll('[data-cfg]').forEach(i => { const c = cart[+i.dataset.cfg]; if (c) c.config = i.value.trim(); });
    const o = document.getElementById('f-optin'); if (o) form.optin = o.checked;
    save();
  }

  function bind() {
    window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
    document.getElementById('menuBtn').addEventListener('click', e => {
      const n = document.getElementById('mainNav'); const o = n.classList.toggle('open');
      e.currentTarget.setAttribute('aria-expanded', o);
    });
    document.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      const d = t.dataset;
      if (d.areq) { openAReq(d.areq, d.adev); return; }
      if ('aclose' in d) { closeAReq(); return; }
      if (d.viewas !== undefined) { viewAs = d.viewas || null; route(); window.scrollTo(0, 0); return; }
      if ('mailcopy' in d) { const t = document.getElementById('mailCopy'); t.select(); try { navigator.clipboard.writeText(t.value); toast('Texte copié'); } catch (err) { document.execCommand('copy'); } return; }
      if ('logout' in d) { setSession(null); compteData = null; viewAs = null; compteInfo = ''; compteErr = ''; route(); return; }
      if ('refresh' in d) { refreshCompte(); return; }
      if ('csv' in d) { const acc = compteData.comptes[myKey()]; const cols = ['Appareil', 'Type', 'État', 'Utilisateur', 'N° de série', 'Début', 'Fin prévue', 'Loyer HT/mois']; const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
        const rows = acc.appareils.map(x => [x.designation, x.categorie, x.etat === 'reconditionne' ? 'Reconditionné' : 'Neuf', x.utilisateur, x.num_serie, x.debut, x.fin, x.offert ? 'Offert' : String(x.loyer_net_ht).replace('.', ',')].map(q).join(';'));
        const b = new Blob(['\ufeff' + [cols.map(q).join(';'), ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8' }); const u = URL.createObjectURL(b); const l = document.createElement('a'); l.href = u; l.download = 'appareils-' + acc.client.nom.toLowerCase().replace(/\W+/g, '-') + '.csv'; l.click(); URL.revokeObjectURL(u); return; }
      if ('export' in d) { api('/admin/export').then(j => { const b = new Blob([JSON.stringify(j, null, 2)], { type: 'application/json' }); const u = URL.createObjectURL(b); const l = document.createElement('a'); l.href = u; l.download = 'riingo-sauvegarde-' + new Date().toISOString().slice(0, 10) + '.json'; l.click(); URL.revokeObjectURL(u); }).catch(err => toast(esc(err.message))); return; }
      if (d.dem) { api('/admin/demandes/' + d.dem, { method: 'PATCH', body: JSON.stringify({ statut: d.st }) }).then(() => refreshCompte()).catch(err => toast(esc(err.message))); return; }
      if (d.add) { addToCart(d.add, 1); toast(`${esc(byId(d.add).nom)} ajouté au devis <a href="#devis">Voir mon devis</a>`); }
      else if (d.pack) { const k = CAT.packs.find(x => x.id === d.pack); k.contenu.forEach(x => byId(x.produit) && addToCart(x.produit, x.quantite)); toast(`Pack ${esc(k.nom)} ajouté <a href="#devis">Voir mon devis</a>`); }
      else if (d.f) { filt[d.f] = d.v; rerender(); }
      else if (d.q) { const id = curProduct(); ppQty[id] = Math.max(1, (ppQty[id] || 1) + +d.q); rerender(); }
      else if (d.addPp) { const q = ppQty[d.addPp] || 1; addToCart(d.addPp, q); toast(`${q} × ${esc(byId(d.addPp).nom)} ajouté au devis <a href="#devis">Voir mon devis</a>`); }
      else if (d.cq) { collect(); const c = cart[+d.cq]; c.q = Math.max(1, c.q + +d.d); save(); rerender(); }
      else if (d.rm) { collect(); cart.splice(+d.rm, 1); save(); rerender(); }
      else if ('back' in d) { collect(); step--; rerender(); }
      else if ('restart' in d) { cart = []; form = {}; sent = null; step = 1; save(); rerender(); }
      else if (d.copy) {
        const done = () => toast('Adresse copiée');
        const fallback = () => { const s = t.parentElement.querySelector('.sel'); const r = document.createRange(); r.selectNodeContents(s); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); toast('Adresse sélectionnée, copiez-la avec Ctrl+C'); };
        try { navigator.clipboard.writeText(d.copy).then(done, fallback); } catch (err) { fallback(); }
      }
    });
    document.addEventListener('click', e => { if (e.target.matches && e.target.matches('.modal-bg')) closeAReq(); });
    document.addEventListener('change', e => {
      if (e.target.id === 'f-siret') chercheSiret(e.target.value);
      if (e.target.dataset && e.target.dataset.dfilter) { devFiltre[e.target.dataset.dfilter] = e.target.value; route(); return; }
      if (e.target.id === 'a-type') { const n = document.getElementById('a-note'); if (n) n.textContent = ['casse', 'vol', 'perte'].includes(e.target.value) ? 'La casse, le vol et la perte ne sont pas couverts par la location. Déclarez-les sans attendre : nous vous indiquerons la marche à suivre (dépôt de plainte en cas de vol, prise en charge par votre assurance).' : ''; }
      const t = e.target;
      if (t.dataset.devis) { api('/admin/devis/' + t.dataset.devis, { method: 'PATCH', body: JSON.stringify({ statut: t.value }) }).then(() => toast('Statut enregistré')).catch(err => toast(esc(err.message))); return; }
      if (t.id === 'importFile' && t.files[0]) { t.files[0].text().then(txt => api('/admin/import', { method: 'POST', body: txt })).then(r => { toast(`Import terminé : ${r.clients} client(s), ${r.appareils} appareil(s), ${r.factures} facture(s)`); refreshCompte(); }).catch(err => toast(esc(err.message || 'Fichier invalide'))); return; }
      if (t.dataset.cqi) { collect(); cart[+t.dataset.cqi].q = Math.max(1, clampQ(t.value)); save(); rerender(); }
      else if (t.id === 'ppq') { ppQty[curProduct()] = Math.max(1, clampQ(t.value)); rerender(); }
      else if (t.dataset.cfg) { const c = cart[+t.dataset.cfg]; if (c) { c.config = t.value.trim(); save(); } }
    });
    document.addEventListener('submit', async e => {
      if (e.target.id === 'loginForm') {
        e.preventDefault(); const em = document.getElementById('f-login').value.trim().toLowerCase();
        const btn = document.getElementById('loginBtn'); btn.disabled = true; btn.textContent = 'Envoi…';
        try { await api('/auth/lien', { method: 'POST', body: JSON.stringify({ email: em }) }); compteErr = ''; loginEmail = em; compteInfo = `Si ${em} est associée à un compte Riingo, un lien de connexion vient de lui être envoyé. Pensez à vérifier vos courriers indésirables.`; }
        catch (err) { compteInfo = ''; compteErr = err.message; }
        route(); return;
      }
      if (e.target.id === 'codeForm') {
        e.preventDefault(); const code = document.getElementById('f-code').value.trim();
        const b = document.getElementById('codeBtn'); b.disabled = true; b.textContent = 'Vérification…';
        try { const j = await api('/auth/code', { method: 'POST', body: JSON.stringify({ email: loginEmail, code }) }); setSession(j.session); compteInfo = ''; compteErr = ''; compteLoading = true; route(); await loadCompte(true); }
        catch (err) { compteErr = err.message; }
        compteLoading = false; route(); return;
      }
      if (e.target.id === 'areqForm') {
        e.preventDefault(); const msg = document.getElementById('a-msg').value.trim(); const er = document.getElementById('a-err');
        if (!msg) { er.hidden = false; er.textContent = 'Ajoutez un message.'; return; }
        const b = document.getElementById('a-send'); b.disabled = true; b.textContent = 'Envoi…';
        try { await api('/demandes', { method: 'POST', body: JSON.stringify({ client_id: myKey(), type: document.getElementById('a-type').value, appareil_id: document.getElementById('a-dev').value || null, message: msg, urgence: document.getElementById('a-urg').value }) }); closeAReq(); toast('Demande envoyée à Riingo'); refreshCompte(); }
        catch (err) { er.hidden = false; er.textContent = err.message; b.disabled = false; b.textContent = 'Envoyer'; }
        return;
      }
      if (e.target.id !== 'qform') return;
      e.preventDefault(); collect();
      const bad = [];
      if (step === 1 && !cart.length && !form.message) bad.push('message');
      const fields = step === 2 ? F2 : step === 3 ? F3 : [];
      fields.forEach(([k, , , req]) => {
        const v = form[k] || '';
        if (req && !v) bad.push(k);
        else if (k === 'siret' && v && !siretValide(v)) bad.push(k);
        else if (k === 'email' && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) bad.push(k);
      });
      document.querySelectorAll('.field').forEach(fd => fd.classList.toggle('invalid', bad.includes(fd.dataset.k)));
      if (bad.length) { const first = document.querySelector('.field.invalid input,.field.invalid select,.field.invalid textarea'); if (first) first.focus(); return; }
      if (step < 3) { step++; route(); window.scrollTo(0, 0); return; }
      sent = payload();
      mailText = devisTexte(sent);
      if (SITE.devis.mode === 'mailto') {
        const ent = sent.entreprise || {}, c = sent.contact || {};
        const subj = `Demande de devis — ${ent.raison_sociale || (c.prenom + ' ' + c.nom)}`;
        mailHref = `mailto:${SITE.devis.email_destinataire}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(mailText)}`;
        window.location.href = mailHref;
      }
      step = 4; route(); window.scrollTo(0, 0);
    });
  }

  /* ---------- Démarrage ---------- */
  Promise.all([fetch('content/site.json', { cache: 'no-cache' }).then(r => r.json()), fetch('content/catalogue.json', { cache: 'no-cache' }).then(r => r.json())])
    .then(([s, c]) => {
      SITE = s; CAT = c;
      cart = cart.filter(l => byId(l.id));
      document.getElementById('demoBanner').hidden = SITE.devis.mode === 'mailto';
      const e = SITE.entreprise;
      document.getElementById('legalLine').textContent = `© ${new Date().getFullYear()} ${e.denomination} · ${e.forme_juridique} · ${e.rcs} · Loyers exprimés hors taxes`;
      document.querySelectorAll('.acct-btn').forEach(b => b.hidden = !compteActif());
      const fc = document.getElementById('footContact'), en = SITE.entreprise;
      if (fc && !fc.dataset.ok) { fc.dataset.ok = 1; fc.innerHTML = `<a href="mailto:${esc(en.email)}">${esc(en.email)}</a>${en.telephone ? `<br><a href="tel:${esc(en.telephone.replace(/\s/g, ''))}">${esc(en.telephone)}</a>` : ''}`; }
      bind(); updateCount();
      const jm = /[?&]jeton=([^&]+)/.exec(location.hash);
      if (jm && compteActif()) {
        compteLoading = true; history.replaceState(null, '', '#compte'); route();
        api('/auth/verifier', { method: 'POST', body: JSON.stringify({ jeton: decodeURIComponent(jm[1]) }) })
          .then(j => { setSession(j.session); return loadCompte(true); })
          .catch(err => { compteErr = err.message; })
          .then(() => { compteLoading = false; route(); });
      } else if (session && compteActif()) { loadCompte().catch(err => { compteErr = err.message; }).then(() => route()); }
      else route();
    })
    .catch(() => { app.innerHTML = '<div class="wrap page-head"><p class="lead">Le contenu du site n\'a pas pu être chargé. Rechargez la page.</p></div>'; });
})();
