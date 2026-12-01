// Électricité lue dans le devis (étape 29, lot 29a, spec de l'étape 29, § 4 à 6) : lignes
// d'électricité reconnues (transfo d'arrivée, armoire, adaptateur, câble P17, boîtier, groupe, câble de tête), puissance
// annoncée, arrivées de la section du mur réglées dans Élec à la préparation (« Préparer les murs »), distribution
// générale du devis en rappel. Fonctions pures, sans accès à l'interface ; appelées par mursDuDevis (devis.js).
// Lot 29b : textes de la carte du planning (`lignesElec` de devis.js) et de la carte « Lu dans le devis » d'Élec.

import { ARRIVEES, TENSION_CALCUL_V, MARGE_DEFAUT } from '../calculs.js';
import { nombre, nombreCourt } from '../format.js';

const sansAccents = (texte) => String(texte ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Mots seuls, entourés d'espaces (« Armoire 63AT : Out 63T » → « armoire 63at out 63t »).
const mots = (texte) => ` ${sansAccents(texte).replace(/[^a-z0-9]+/g, ' ').trim()} `;
const decimal = (texte) => Number(String(texte).replace(',', '.'));
const pluriel = (n, un, plusieurs) => `${nombre(n)} ${n > 1 ? plusieurs : un}`;

// ---------------------------------------------------------------------------
// Lecture d'une ligne
// ---------------------------------------------------------------------------

// Type d'une prise ou d'un câble : tétra, tet ou tri : tri ; mono : mono ; rien d'écrit : null.
function typeEcrit(m) {
  if (/ (?:tetra|tet|tri|triphase|tetrapolaire) /.test(m)) return 'tri';
  if (/ (?:mono|monophase) /.test(m)) return 'mono';
  return null;
}
// Intensité de la prise P17 (« P17 32A », « P1732A » collé).
const intensiteP17 = (m) => {
  const r = / p17 ?(\d{2,3}) ?a/.exec(m);
  return r ? Number(r[1]) : null;
};
const lireKva = (texte) => {
  const r = /(\d+(?:[.,]\d+)?) ?kva(?![a-z0-9])/.exec(sansAccents(texte));
  return r ? decimal(r[1]) : null;
};
// Intensité d'après la puissance (spec § 4, 1) : I = kVA × 1 000 / (√3 × 400) en tri, kVA × 1 000 / 230 en mono, partie entière.
const intensiteDeKva = (kva, type) => Math.floor(type === 'mono' ? kva * 1000 / 230 : kva * 1000 / (Math.sqrt(3) * 400));
const libre = (type, intensiteA) => intensiteA !== null && !ARRIVEES[type].includes(intensiteA);
// Longueur en mètres (« - 20m », « > 5m »), la dernière écrite.
const longueur = (texte) => {
  const toutes = [...sansAccents(texte).matchAll(/(\d+(?:[.,]\d+)?) ?m(?![a-z0-9])/g)];
  return toutes.length ? decimal(toutes.at(-1)[1]) : null;
};

function lireTransfo(m, texte) {
  if (!/ (?:transformateurs?|transfos?) /.test(m)) return null;
  const kva = lireKva(texte);
  const p17 = intensiteP17(m);
  if (kva === null && p17 === null) return null;
  const type = p17 !== null ? (typeEcrit(m) ?? 'tri') : (/ mono /.test(m) ? 'mono' : 'tri');
  const intensiteA = p17 ?? intensiteDeKva(kva, type);
  return { categorie: 'transfo', type, intensiteA, libre: libre(type, intensiteA), kva, intensiteDeduite: p17 === null };
}

// Matériel d'une armoire écrit après « Out » ou « > » : éléments séparés par « / », « + » ou une espace devant « n x ».
function materielArmoire(texte) {
  const debut = texte.search(/\bout\b|>/i);
  if (debut < 0) return { sorties32Tri: null, prises16: null, rappels: [], nonLus: [] };
  const suite = texte.slice(debut).replace(/^(?:out\b|>)\s*/i, '');
  const elements = suite.split(/\s*[/+]\s*|\s+(?=\d+\s*x\s)/i).map((e) => e.trim()).filter(Boolean);
  let sorties = 0;
  let prises = 0;
  const rappels = [];
  const nonLus = [];
  for (const e of elements) {
    const r = /^(\d+)\s*x\s*(.+)$/i.exec(e) ?? /^(\d+)\s+(pc.*)$/i.exec(e);
    const n = r ? Number(r[1]) : 1;
    const reste = sansAccents(r ? r[2] : e);
    if (/^pc\s?16/.test(reste)) prises += n;
    else if (/^pc/.test(reste)) nonLus.push(e);
    else if (/^32\s*(?:tetra|tet|at|t)\b/.test(reste)) {
      sorties += n;
      if (/champignon/.test(reste)) rappels.push(e);
    } else if (/^\d+\s*(?:tetra|tet|at|t|mono|m)\b|soca|harting|champignon/.test(reste)) rappels.push(e);
  }
  // « PC1 » (faute du devis) : rien supposé.
  return { sorties32Tri: sorties, prises16: nonLus.length && !prises ? null : prises, rappels, nonLus };
}

function lireArmoire(m, texte) {
  let intensiteA = null;
  let suffixe = 't';
  const ecrite = !/ (?:housses?|pour) (?:[a-z]+ )*?armoires? /.test(m) && / armoires? (?:[a-z]+ )*?(\d+) ?([a-z]*) /.exec(m);
  if (ecrite) [, intensiteA, suffixe] = ecrite;
  else {
    const t = sansAccents(texte);
    const r = /(?:^|\s)ar(\d+)t(?=[\s/]|$)/.exec(t) ?? /(?:^|\s)(\d+) ?tet\s*>/.exec(t);
    if (!r) return null;
    intensiteA = r[1];
  }
  const mono = /^(?:m|mono)$/.test(suffixe);
  const typeAConfirmer = !mono && !/^(?:at|t|tet|tetra|tri)$/.test(suffixe);
  return { categorie: 'armoire', type: mono ? 'mono' : 'tri', intensiteA: Number(intensiteA), typeAConfirmer, ...materielArmoire(texte) };
}

const lireAdaptateur = (m) => (/ (?:adapt|adaptateurs?|kits?) /.test(m) && / (?:p17|tetra|tet|32 ?a|63 ?a) /.test(m) ? { categorie: 'adaptateur' } : null);

function lireCable(m, texte) {
  const intensiteA = intensiteP17(m);
  const type = typeEcrit(m);
  if (intensiteA === null || !type) return null;
  const epanoui = / epanouis? /.test(m);
  return { categorie: 'cable', type, intensiteA, longueurM: epanoui ? null : longueur(texte.replace(/^.*?p\s?17\s?\d+\s?a/i, '')), epanoui };
}

function lireBoitier(m) {
  if (!(/ boitiers? /.test(m) || / alimentation 32 ?a /.test(m)) || !/ pc ?16/.test(m) || !/ 32 ?(?:at|a|mono|m|tetra|tet|t) /.test(m)) return null;
  const type = / (?:tri|tetra|tet) /.test(m) || / 32 ?(?:at|tet|t) /.test(m) ? 'tri' : 'mono';
  const r = /(\d+) ?x? ?pc ?16/.exec(m);
  return { categorie: 'boitier', type, prises: r ? Number(r[1]) : null };
}

function lireGroupe(m, texte) {
  if (!/ (?:groupes? electrogenes?|powerlocks?) /.test(m)) return null;
  const type = / mono /.test(m) ? 'mono' : 'tri';
  const kva = lireKva(texte);
  const ecrite = / (\d+) ?a /.exec(m);
  const intensiteA = ecrite ? Number(ecrite[1]) : (kva !== null ? intensiteDeKva(kva, type) : null);
  return { categorie: 'groupe', type, intensiteA, libre: libre(type, intensiteA), kva, intensiteDeduite: !ecrite && kva !== null };
}

const lireCableTete = (m, texte) => (/ cables? d alimentation /.test(m) && / vers pc ?16/.test(m) ? { categorie: 'cableTete', longueurM: longueur(texte) } : null);

// Catégories essayées dans l'ordre de la spec (§ 4) : la première qui convient l'emporte.
function categorie(texte) {
  const m = mots(texte);
  return lireTransfo(m, texte) ?? lireArmoire(m, texte) ?? lireAdaptateur(m) ?? lireCable(m, texte) ?? lireBoitier(m) ?? lireGroupe(m, texte) ?? lireCableTete(m, texte);
}

// Ligne classée (`classerDevis`) lue comme de l'électricité : désignation, puis référence ; hors d'une section de mur
// (`horsMur`), les autres lignes du domaine ÉLECTRICITÉ en « autre ». Quantité 0 : null ; illisible : 1, à vérifier.
export function lireLigneElec(ligne, { horsMur = false } = {}) {
  const q = ligne?.quantite;
  if (q === 0) return null;
  const lue = categorie(ligne.designation) ?? categorie(ligne.ref)
    ?? (horsMur && ligne.domaine === 'ÉLECTRICITÉ' ? { categorie: 'autre' } : null);
  if (!lue) return null;
  const lisible = typeof q === 'number' && Number.isFinite(q);
  return { ...lue, quantite: lisible ? q : 1, quantiteAVerifier: !lisible, ref: ligne.ref ?? '', designation: ligne.designation ?? '' };
}

// Puissance annoncée en W (« [Consommation : 18kw] ») : une valeur en kW, kVA (comptés comme des kW, choix de
// conception) ou W, précédée de « consommation », « conso » ou « puissance ». Rien : null.
export function puissanceAnnoncee(texte) {
  const r = /(?:consommation|conso|puissance)s?\b[^0-9]{0,20}?(\d+(?:[.,]\d+)?)\s*(kva|kw|watts?|w)(?![a-z0-9])/.exec(sansAccents(texte));
  if (!r) return null;
  return decimal(r[1]) * (r[2].startsWith('k') ? 1000 : 1);
}

// Transfo d'arrivée plus faible que son arrivée (spec § 5) : kVA × 1 000 ÷ 3 par phase en tri (kVA × 1 000 en mono)
// contre U × I × marge. Assez fort, ou puissance inconnue : null.
export function alerteTransfo(arrivee, { tensionV = TENSION_CALCUL_V, marge = MARGE_DEFAUT } = {}) {
  if (!(arrivee?.kva > 0)) return null;
  const tri = arrivee.type === 'tri';
  const parPhase = arrivee.kva * 1000 / (tri ? 3 : 1);
  const utile = tensionV * arrivee.intensiteA * marge;
  if (parPhase >= utile) return null;
  return `Le transfo de ${nombre(arrivee.kva)} kVA donne ${nombre(parPhase)} VA${tri ? ' par phase' : ''}, moins que les ${nombre(utile)} W utiles de l'arrivée ${arrivee.intensiteA} A ${arrivee.type}.`;
}

// ---------------------------------------------------------------------------
// Distribution du mur, distribution générale, réglages à la préparation
// ---------------------------------------------------------------------------

export const ARRIVEES_NON_LUES = 'Arrivées non lues dans le devis : demande-les au chef de projet.';
const BRANCHEMENT = 'Branchement à confirmer.';
const MATERIEL_LIBRE = 'Matériel de l\'armoire lu dans le devis, toutes ses prises supposées libres.';
const VERSION_DEVIS_ELEC = 1;

const unites = (l) => Array.from({ length: Math.max(0, Math.round(l.quantite)) }, () => l);
const texteArrivee = (l) => `${l.intensiteA} A ${l.type}`;

// Arrivées d'une section de mur (spec § 5) : transfos, sinon armoires, sinon groupe ou Powerlock, sinon une arrivée
// du câble P17 le plus fort (à égalité, tri). Chaque arrivée : valeurs neutres et, pour une armoire, son matériel.
function arriveesSection(lignes) {
  const de = (c) => lignes.filter((l) => l.categorie === c);
  let sources = de('transfo').flatMap(unites);
  let origine = 'transfo';
  if (!sources.length) [sources, origine] = [de('armoire').flatMap(unites), 'armoire'];
  if (!sources.length) [sources, origine] = [de('groupe').filter((l) => l.intensiteA !== null).flatMap(unites), 'groupe'];
  if (!sources.length) {
    const cables = de('cable');
    const plusFort = cables.reduce((a, c) => (!a || c.intensiteA > a.intensiteA || (c.intensiteA === a.intensiteA && c.type === 'tri' && a.type !== 'tri') ? c : a), null);
    [sources, origine] = [plusFort ? [plusFort] : [], 'cable'];
  }
  return sources.map((l) => {
    const tri32 = l.type === 'tri' && l.intensiteA === 32 && !l.libre;
    const branchement = origine !== 'armoire' && tri32 ? 'boitier' : 'armoire';
    const aConfirmer = origine !== 'armoire' || Boolean(l.intensiteDeduite) || Boolean(l.typeAConfirmer);
    return {
      neutre: { type: l.type, intensiteA: l.intensiteA, branchement, origine, kva: l.kva ?? null, aConfirmer },
      libre: Boolean(l.libre), prises16: l.prises16 ?? null, sorties32Tri: l.sorties32Tri ?? null, ligne: l,
    };
  });
}

// Rappels de la section : arrivées, puis matériel dans l'ordre du devis.
function rappelsSection(lignes, arrivees, { murs, repartir }) {
  const rappels = [];
  const origine = arrivees[0]?.neutre.origine;
  if (!arrivees.length) rappels.push(ARRIVEES_NON_LUES);
  if (repartir) rappels.push(`${arrivees.length} arrivées pour ${murs} murs : à répartir dans Élec.`);
  if (origine === 'cable') rappels.push('Arrivée déduite d\'un câble P17, à confirmer.');
  const deduits = new Set(arrivees.filter((a) => a.ligne.intensiteDeduite).map((a) => a.ligne));
  for (const l of deduits) {
    rappels.push(`${l.categorie === 'transfo' ? 'Transfo' : 'Groupe'} ${nombre(l.kva)} kVA : intensité déduite de la puissance (${texteArrivee(l)}), à confirmer.`);
  }
  for (const l of new Set(arrivees.filter((a) => a.ligne.typeAConfirmer).map((a) => a.ligne))) rappels.push(`Armoire ${l.intensiteA} A : type à confirmer (comptée en tri).`);
  if (!repartir && arrivees.some((a) => a.neutre.origine !== 'armoire')) rappels.push(BRANCHEMENT);
  if (!repartir && origine === 'armoire' && arrivees.some((a) => a.prises16 !== null || a.sorties32Tri !== null)) rappels.push(MATERIEL_LIBRE);
  for (const l of lignes) {
    if (l.quantiteAVerifier) rappels.push(`${l.designation || l.ref} : quantité à vérifier (comptée 1).`);
    if (l.categorie === 'armoire' && origine === 'transfo') rappels.push(`Armoire ${texteArrivee(l)} de la section : rappel seulement, les arrivées viennent des transfos.`);
    if (l.categorie === 'boitier' && l.type === 'mono') rappels.push(`${pluriel(l.quantite, 'boîtier', 'boîtiers')} 32 A mono : pas un boîtier 32 A tri de l'appli.`);
    if (l.categorie === 'boitier' && l.type === 'tri' && l.prises !== null && l.prises !== 6 && l.prises !== 3) rappels.push(`${l.prises} prises par boîtier : l'appli connaît 6 ou 3.`);
    if (l.categorie === 'cableTete') {
      rappels.push(`${pluriel(l.quantite, 'câble d\'alimentation', 'câbles d\'alimentation')}${l.longueurM !== null ? ` ${nombre(l.longueurM)} m` : ''} vers PC16.`);
    }
    if (l.categorie === 'groupe' && l.intensiteA === null) rappels.push(`${l.designation} : groupe ou Powerlock sans intensité ni puissance lisible.`);
  }
  return rappels;
}

// Ligne utile (spec § 5, « analyser le reste ») : arrivées P17 32 A tri du mur (hors armoire) face aux sorties P17
// 32 A tri des armoires de la distribution générale ; moins de sorties que d'arrivées : alerte.
function phraseSorties(arrivees, generale, murs) {
  const a = arrivees.filter((x) => x.neutre.origine !== 'armoire' && x.neutre.type === 'tri' && x.neutre.intensiteA === 32 && !x.libre).length;
  if (!a) return null;
  const parType = new Map();
  let sorties = 0;
  for (const l of generale) {
    if (l.categorie !== 'armoire' || !(l.sorties32Tri > 0)) continue;
    const cle = texteArrivee(l);
    parType.set(cle, (parType.get(cle) ?? 0) + l.quantite);
    sorties += l.sorties32Tri * l.quantite;
  }
  if (!sorties) return null;
  const liste = [...parType].map(([cle, n]) => `${pluriel(n, 'armoire', 'armoires')} ${cle}`).join(', ');
  const texte = `Le devis prévoit ${pluriel(sorties, 'sortie', 'sorties')} P17 32 A tri sur ses armoires (${liste}) pour ${a > 1 ? 'les ' : 'l\''}${pluriel(a, 'arrivée', 'arrivées')} ${murs > 1 ? 'des murs' : 'du mur'}.`;
  return { texte, alerte: sorties < a };
}

// Saisie d'une arrivée ajoutée d'Élec : mêmes champs que `nouvelleSaisieArrivee` (ecran-arrivees.js, test PL47).
const saisieArrivee = (a, id) => ({
  id, type: a.neutre.type, intensite: a.libre ? 'libre' : String(a.neutre.intensiteA), libre: a.libre ? String(a.neutre.intensiteA) : '',
  branchement: a.neutre.branchement, distance: '', prises16: a.prises16 === null ? '' : String(a.prises16), sortiesP17: a.sorties32Tri === null ? '' : String(a.sorties32Tri),
});

// Formulaires d'un mur (spec § 6) : form-elec (arrivée 1, autresArrivees, devisElec neutre toujours) et form-distribution
// (matériel de ses armoires du devis, boîtiers 32 A tri de la section). `arrivees` : celles du mur.
function formulairesMur(arrivees, { nom, boitiers, prisesParBoitier, puissanceW, murs, repartir }) {
  const elec = {};
  const distribution = {};
  if (arrivees.length) {
    const [premiere, ...autres] = arrivees;
    elec.typeArrivee = premiere.neutre.type;
    elec.arriveeA = premiere.libre ? 'libre' : String(premiere.neutre.intensiteA);
    if (premiere.libre) elec.arriveeLibre = String(premiere.neutre.intensiteA);
    elec.branchement1 = premiere.neutre.branchement;
    if (autres.length) elec.autresArrivees = JSON.stringify(autres.map((a, i) => saisieArrivee(a, `arr-${i + 2}`)));
    if (premiere.neutre.origine === 'armoire') {
      if (premiere.prises16 !== null) distribution.prises16 = String(premiere.prises16);
      if (premiere.sorties32Tri !== null) distribution.sortiesP17 = String(premiere.sorties32Tri);
      if (Object.keys(distribution).length || autres.some((a) => a.prises16 !== null || a.sorties32Tri !== null)) distribution.choixDistribution = 'materiel';
    }
  }
  if (boitiers) {
    distribution.choixDistribution = 'materiel';
    distribution.boitiers = String(boitiers);
    if (prisesParBoitier) distribution.prisesParBoitier = String(prisesParBoitier);
  }
  const materiel = 'choixDistribution' in distribution;
  // Valeurs neutres seulement : il part dans l'export d'une presta (spec § 6, constat 1). Nom proposé du mur (lot 29b,
  // choix accordé, déjà exporté comme nom du mur) : il retrouve la section du mur dans la garde des devis.
  const devisElec = { v: VERSION_DEVIS_ELEC, nom, arrivees: arrivees.map((a) => a.neutre), puissanceW, materiel, murs, ...(repartir ? { repartir } : {}) };
  return { 'form-elec': { ...elec, devisElec: JSON.stringify(devisElec) }, ...(materiel ? { 'form-distribution': distribution } : {}) };
}

// Électricité du devis pour « Préparer les murs » : `classe` (`classerDevis`), `sectionsMur` [{ section, noms }] (les
// sections qui proposent un mur, noms uniques de leurs murs), `nommeMur(texte)` : un mot de la liste MUR LED.
// Rend `formulaires` (pour chaque section de mur, ceux de chacun de ses murs) et `elec` (sections, générale, ailleurs).
export function elecDuDevis(classe, sectionsMur, { nommeMur = () => false } = {}) {
  const duMur = new Set(sectionsMur.map((x) => x.section));
  const generale = [];
  const ailleurs = [];
  let puissanceGenerale = null;
  for (const s of classe) {
    if (duMur.has(s)) continue;
    puissanceGenerale ??= puissanceAnnoncee(s.titre);
    for (const l of s.lignes) {
      const lue = lireLigneElec(l, { horsMur: true });
      if (!lue) continue;
      puissanceGenerale ??= puissanceAnnoncee(l.designation);
      (nommeMur(l.designation) || nommeMur(s.titre) ? ailleurs : generale).push({ ...lue, section: s.titre });
    }
  }
  const formulaires = [];
  const sections = sectionsMur.map(({ section: s, noms }) => {
    const lignes = s.lignes.map((l) => lireLigneElec(l)).filter(Boolean);
    const puissanceW = puissanceAnnoncee(s.titre) ?? s.lignes.map((l) => puissanceAnnoncee(l.designation)).find((p) => p !== null) ?? null;
    const arrivees = arriveesSection(lignes);
    const n = noms.length;
    const parMur = arrivees.length % n === 0 ? arrivees.length / n : null;
    const repartir = parMur === null ? arrivees.length : null;
    const tri = lignes.filter((l) => l.categorie === 'boitier' && l.type === 'tri');
    const nbBoitiers = tri.reduce((t, l) => t + Math.round(l.quantite), 0);
    const prises = [...new Set(tri.map((l) => l.prises))];
    const prisesParBoitier = prises.length === 1 && [6, 3].includes(prises[0]) ? prises[0] : null;
    const boitiers = nbBoitiers % n === 0 ? nbBoitiers / n : 0;
    const rappels = rappelsSection(lignes, arrivees, { murs: n, repartir });
    if (nbBoitiers && !boitiers) rappels.push(`${pluriel(nbBoitiers, 'boîtier', 'boîtiers')} 32 A tri pour ${n} murs : à répartir dans Élec.`);
    formulaires.push(noms.map((nom, j) => formulairesMur(parMur === null ? [] : arrivees.slice(j * parMur, (j + 1) * parMur),
      { nom, boitiers, prisesParBoitier, puissanceW, murs: n, repartir })));
    const alertes = [...new Set(arrivees.filter((a) => a.neutre.origine === 'transfo').map((a) => alerteTransfo(a.neutre)).filter(Boolean))];
    return { titre: s.titre, murs: noms, arrivees: arrivees.map((a) => a.neutre), puissanceW, lignes, rappels, alertes, phrase: phraseSorties(arrivees, generale, n) };
  });
  return {
    formulaires,
    elec: { sections, generale: { lignes: generale, puissanceW: puissanceGenerale }, ailleurs: { lignes: ailleurs, repartir: sectionsMur.length > 1 } },
  };
}

// ---------------------------------------------------------------------------
// Textes des écrans (lot 29b) : carte du planning et carte « Lu dans le devis » d'Élec
// ---------------------------------------------------------------------------

export const TITRE_GENERALE = 'Distribution générale du devis (partagée avec les autres métiers, rien de réglé)';
export const DETAIL_ABSENT = 'Détail du devis absent de cet appareil.';
export const BOITIER_REFUSE = 'Branchement à confirmer : sur une armoire, l\'arrivée porte plus de lignes.';
export const ARRIVEES_MODIFIEES = 'Arrivées modifiées depuis le devis.';
const kw = (w) => `${nombreCourt(w / 1000, 1)} kW`;
const ORIGINES = {
  transfo: ['transfo', 'transfos'], armoire: ['armoire du devis', 'armoires du devis'], groupe: ['groupe ou Powerlock', 'groupes ou Powerlock'],
  cable: ['déduite d\'un câble P17', 'déduites d\'un câble P17'],
};

// Arrivées neutres (`devisElec.arrivees`, `elec.sections[].arrivees`) en texte : « 2 arrivées 32 A tri (transfos 20 kVA) ».
export function texteArrivees(arrivees) {
  const groupes = new Map();
  for (const a of arrivees) {
    const cle = [a.intensiteA, a.type, a.origine, a.kva ?? ''].join('|');
    const g = groupes.get(cle) ?? { a, n: 0 };
    g.n += 1;
    groupes.set(cle, g);
  }
  return [...groupes.values()].map(({ a, n }) => {
    const [un, plusieurs] = ORIGINES[a.origine] ?? ['', ''];
    const origine = `${n > 1 ? plusieurs : un}${a.kva ? ` ${nombreCourt(a.kva, 1)} kVA` : ''}`;
    return `${pluriel(n, 'arrivée', 'arrivées')} ${a.intensiteA} A ${a.type}${origine ? ` (${origine})` : ''}`;
  }).join(' + ');
}
const aBranchementAConfirmer = (arrivees) => arrivees.some((a) => a.origine !== 'armoire');

// Matériel de la distribution générale en rappel, une ligne par sorte (armoires, boîtiers, câbles P17 par type et
// intensité avec leurs longueurs, câbles de tête, autre matériel).
const quantite = (l) => l.quantite;
function parCle(lignes, cle) {
  const groupes = new Map();
  for (const l of lignes) {
    const k = cle(l);
    groupes.set(k, [...(groupes.get(k) ?? []), l]);
  }
  return [...groupes.values()];
}
const total = (liste) => liste.reduce((t, l) => t + quantite(l), 0);
const longueurs = (liste) => parCle(liste, (l) => (l.epanoui ? 'epanoui' : l.longueurM)).map((g) => {
  const l = g[0];
  return `${nombreCourt(total(g), 1)} × ${l.epanoui ? 'épanoui' : (l.longueurM === null ? 'longueur non lue' : `${nombreCourt(l.longueurM, 1)} m`)}`;
}).join(', ');
const n1 = (n) => nombreCourt(n, 1);
const pl = (n, un, plusieurs) => `${n1(n)} ${n > 1 ? plusieurs : un}`;
const TEXTES_GENERALE = [
  ['transfo', (l) => `${l.kva}|${l.intensiteA}|${l.type}`, (g, l) => `${pl(total(g), 'transfo', 'transfos')}${l.kva ? ` ${n1(l.kva)} kVA` : ''} (${l.intensiteA} A ${l.type})`],
  ['armoire', (l) => `${l.intensiteA}|${l.type}|${l.sorties32Tri}|${l.prises16}|${l.typeAConfirmer}`, (g, l) => {
    const materiel = [l.sorties32Tri > 0 ? pl(l.sorties32Tri, 'sortie P17 32 A tri', 'sorties P17 32 A tri') : null, l.prises16 > 0 ? pl(l.prises16, 'prise 16 A', 'prises 16 A') : null,
      l.typeAConfirmer ? 'type à confirmer' : null].filter(Boolean);
    return `${pl(total(g), 'armoire', 'armoires')} ${l.intensiteA} A ${l.type}${materiel.length ? ` (${materiel.join(', ')}${total(g) > 1 && (l.sorties32Tri > 0 || l.prises16 > 0) ? ' chacune' : ''})` : ''}`;
  }],
  ['groupe', (l) => `${l.intensiteA}|${l.type}|${l.kva}`, (g, l) => `${pl(total(g), 'groupe ou Powerlock', 'groupes ou Powerlock')}${l.intensiteA !== null ? ` ${l.intensiteA} A ${l.type}` : ''}${l.kva ? ` (${n1(l.kva)} kVA)` : ''}`],
  ['boitier', (l) => `${l.type}|${l.prises}`, (g, l) => `${pl(total(g), 'boîtier', 'boîtiers')} 32 A ${l.type}${l.prises ? ` (${pl(l.prises, 'prise 16 A', 'prises 16 A')})` : ''}`],
  ['cable', (l) => `${l.intensiteA}|${l.type}`, (g, l) => `${pl(total(g), 'câble', 'câbles')} P17 ${l.intensiteA} A ${l.type} (${longueurs(g)})`],
  ['adaptateur', () => '', (g) => `${pl(total(g), 'adaptateur ou kit P17', 'adaptateurs ou kits P17')}`],
  ['cableTete', (l) => l.longueurM, (g, l) => `${pl(total(g), 'câble d\'alimentation', 'câbles d\'alimentation')}${l.longueurM !== null ? ` ${n1(l.longueurM)} m` : ''} vers PC16`],
  ['autre', (l) => l.designation || l.ref, (g, l) => `Autre : ${l.designation || l.ref} (${n1(total(g))})`],
];

// Lignes de la distribution générale repliée : matériel, puissance annoncée, ligne utile des sections données (en alerte
// quand il manque des sorties), lignes qui nomment le mur ailleurs. Rien : liste vide.
export function lignesGenerale(elec, sections = elec?.sections ?? []) {
  const lignes = [];
  const generale = elec?.generale?.lignes ?? [];
  for (const [categorie, cle, texte] of TEXTES_GENERALE) {
    for (const g of parCle(generale.filter((l) => l.categorie === categorie), cle)) lignes.push({ texte: `${texte(g, g[0])}.`, alerte: false });
  }
  if (elec?.generale?.puissanceW) lignes.push({ texte: `Puissance annoncée : ${kw(elec.generale.puissanceW)}.`, alerte: false });
  for (const s of sections) if (s.phrase) lignes.push({ texte: s.phrase.texte, alerte: s.phrase.alerte });
  const ailleurs = elec?.ailleurs?.lignes ?? [];
  for (const l of ailleurs) {
    lignes.push({ texte: `Pour le mur, ailleurs dans le devis : ${n1(l.quantite)} × ${l.designation || l.ref}${l.section ? ` (${l.section})` : ''}${elec.ailleurs.repartir ? ', à répartir entre les murs' : ''}.`, alerte: false });
  }
  return lignes;
}

// Ligne de chaque section de mur pour la carte du planning (`lignesElec` de devis.js) : arrivées lues ou la phrase de la
// réponse 4 (en alerte), puissance annoncée, alertes des transfos ; murs déjà préparés : « vérifie Élec ».
export function lignesSectionElec(s, { prepares = new Set() } = {}) {
  const titre = s.titre || 'Sans titre';
  const n = s.murs.length;
  const a = s.arrivees.length;
  const lignes = [];
  if (!a) lignes.push({ texte: `${titre} : ${ARRIVEES_NON_LUES}`, alerte: true });
  else if (a % n) lignes.push({ texte: `${titre} : ${a} arrivées pour ${n} murs : à répartir dans Élec.`, alerte: true });
  else {
    const deja = n > 0 && s.murs.every((m) => prepares.has(m)) ? (n > 1 ? ' ; murs déjà préparés, vérifie Élec' : ' ; mur déjà préparé, vérifie Élec') : '';
    lignes.push({ texte: `${titre} : ${texteArrivees(s.arrivees)}${n > 1 ? `, ${a / n} par mur` : ''}${aBranchementAConfirmer(s.arrivees) ? ', branchement à confirmer' : ''}${deja}.`, alerte: false });
  }
  if (s.puissanceW) lignes.push({ texte: `${titre} : puissance annoncée de ${kw(s.puissanceW)}${n > 1 ? ` pour ${n} murs` : ''}.`, alerte: false });
  for (const t of s.alertes) lignes.push({ texte: `${titre} : ${t}`, alerte: true });
  return lignes;
}

// Champ caché `devisElec` lu : null s'il est vide, illisible ou d'une autre version.
export function lireDevisElec(texte) {
  try {
    const d = JSON.parse(texte || 'null');
    return d && d.v === VERSION_DEVIS_ELEC && Array.isArray(d.arrivees) ? d : null;
  } catch {
    return null;
  }
}

// Arrivées d'Élec changées depuis le devis (spec § 7) : nombre d'arrivées, type, intensité et branchement de chacune ;
// devis sans arrivée réglée : rien à comparer.
export function arriveesModifiees(devisElec, actuelles) {
  const lues = devisElec?.arrivees ?? [];
  if (!lues.length) return false;
  const cle = (a) => [a.type, Number(a.intensiteA), a.branchement === 'boitier' ? 'boitier' : 'armoire'].join('|');
  return lues.length !== actuelles.length || lues.some((a, i) => cle(a) !== cle(actuelles[i]));
}

// Carte « Lu dans le devis » d'Élec (spec § 7) : `devisElec` (valeurs neutres du mur), `detail` (section du mur et `elec`
// relus dans la garde des devis, null sans garde), `actuelles` (arrivées d'Élec : type, intensité, branchement),
// `pMaxW` (puissance du mur ouvert en P max, null sans calcul), `moyenneW` (en moyenne d'après la fiche, ou null),
// `boitierRefuse`. Rend { lignes: [{ texte, genre: 'alerte' | 'info' | 'aide' | null }], generale: [{ texte, alerte }] }.
export function carteElec(devisElec, { detail = null, actuelles = [], pMaxW = null, moyenneW = null, boitierRefuse = false } = {}) {
  const lignes = [];
  const ajouter = (texte, genre = null) => lignes.push({ texte, genre });
  const arrivees = devisElec.arrivees;
  const n = devisElec.murs > 1 ? devisElec.murs : 1;
  if (arrivees.length) ajouter(`Arrivées lues : ${texteArrivees(arrivees)}.`);
  else if (devisElec.repartir) ajouter(`${devisElec.repartir} arrivées pour ${n} murs : à répartir dans Élec.`, 'alerte');
  else ajouter(ARRIVEES_NON_LUES, 'alerte');
  if (aBranchementAConfirmer(arrivees)) ajouter(BRANCHEMENT);
  if (boitierRefuse) ajouter(BOITIER_REFUSE, 'alerte');
  if (arriveesModifiees(devisElec, actuelles)) ajouter(ARRIVEES_MODIFIEES, 'info');
  if (devisElec.puissanceW) {
    const annonce = `Le devis annonce ${kw(devisElec.puissanceW)}${n > 1 ? ` pour ${n} murs` : ''}`;
    if (!(pMaxW > 0)) ajouter(`${annonce}.`);
    else {
      const demande = n * pMaxW;
      const calcul = n > 1 ? `${n} murs comme celui-ci demandent ${kw(demande)} en P max (calcul de l'appli, murs supposés identiques)` : `le mur demande ${kw(demande)} en P max (calcul de l'appli)`;
      if (devisElec.puissanceW >= demande) ajouter(`${annonce} ; ${calcul}.`);
      else ajouter(`${annonce} ; ${calcul}. Le devis compte peut-être une consommation moyenne${moyenneW > 0 ? ` (la fiche donne ${kw(n * moyenneW)} en moyenne)` : ''}.`, 'alerte');
    }
  }
  if (!detail) {
    ajouter(DETAIL_ABSENT, 'aide');
    return { lignes, generale: [] };
  }
  const deja = new Set([ARRIVEES_NON_LUES, BRANCHEMENT]);
  for (const t of detail.section.rappels) if (!deja.has(t) && !/arrivées pour \d+ murs : à répartir/.test(t)) ajouter(t);
  for (const t of detail.section.alertes) ajouter(t, 'alerte');
  return { lignes, generale: lignesGenerale(detail.elec, [detail.section]) };
}
