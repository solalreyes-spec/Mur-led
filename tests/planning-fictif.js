// Plannings iCal inventés pour la série PL (étape 23) : trois boîtes fictives (« Boîte A », « Boîte B », « Boîte C »),
// prestas, salles et clients fictifs. Ils reproduisent les particularités relevées sur de vrais exports du
// 27/10/2026 (spec de l'étape 23, § 4), sans aucune de leurs données : un événement par phase, nom de presta avec
// plusieurs « / », catégorie avec une espace finale, « Demontage » sans accent, heures en UTC, minuit écrit 23:59:59,
// indisponibilités « Autre » et « Travail = … », retour à la ligne nu (LF seul) dans un fichier en CRLF, lignes de
// plus de 75 octets non repliées.

// Instant de référence des tests : mardi 27/10/2026 à 10 h, heure de Paris (heure d'hiver).
export const MAINTENANT_FICTIF = Date.UTC(2026, 9, 27, 9, 0, 0);

const ENTETE_EVENEMENT = '20261027T020000Z';

// Un événement au format d'Eventsoft. `debut` et `fin` : valeurs iCal telles quelles (« 20260612T060000Z »).
// `lieu` absent : pas de ligne LOCATION ; `client` absent : DESCRIPTION vide, comme pour les indisponibilités.
export function vevent({ uid, debut, fin, summary, categories, lieu, client, geo }) {
  return [
    'BEGIN:VEVENT',
    `DTSTART:${debut}`,
    `DTEND:${fin}`,
    `SUMMARY:${summary}`,
    ...(lieu === undefined ? [] : [`LOCATION:${lieu}`]),
    ...(geo === undefined ? [] : [`GEO:${geo}`]),
    `UID:${uid}`,
    ...(categories === undefined ? [] : [`CATEGORIES:${categories}`]),
    `DESCRIPTION:${client ?? ''}`,
    `DTSTAMP:${ENTETE_EVENEMENT}`,
    `CREATED:${ENTETE_EVENEMENT}`,
    'LAST-MODIFIED:19700101T000000Z',
    'SEQUENCE:0',
    'TRANSP:OPAQUE',
    'STATUS:CONFIRMED',
    'CLASS:PUBLIC',
    'X-MICROSOFT-CDO-BUSYSTATUS:BUSY',
    'END:VEVENT',
  ];
}

// Un calendrier complet. `sep` : fin de ligne (CRLF comme Eventsoft, ou LF seul pour PL1).
export function calendrier({ calname, evenements, sep = '\r\n' }) {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Fictif//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'COLOR:DodgerBlue',
    'REFRESH-INTERVAL;VALUE=DURATION:PT30M',
    'X-PUBLISHED-TTL:PT30M',
    'X-WR-RELCALID;VALUE=TEXT:calendrier-fictif',
    `X-WR-CALNAME:${calname}`,
    'X-WR-CALDESC:Agenda des prestations EventSoft / Planning fictif / Technicien FICTIF',
    'X-WR-TIMEZONE:Europe/Paris',
    ...evenements.flatMap(vevent),
    'END:VCALENDAR',
  ].join(sep) + sep;
}

// Boîte A : « Installation » avec une espace finale, nom de presta à plusieurs « / », démontage de nuit rattaché à la
// veille, lieu de plus de 75 octets non replié, indisponibilité « Autre / Indisponible sur demande… ».
export const EVENEMENTS_A = [
  {
    uid: 'a1@fictif', debut: '20260612T060000Z', fin: '20260612T160000Z',
    summary: 'Salon fictif / Hall 1 / Stand 12 / Installation', categories: 'Installation ',
    lieu: 'Parc des expositions fictif, hall 1, allée centrale, porte de livraison numéro 4',
    client: 'Agence fictive A', geo: '48.8566;2.3522',
  },
  {
    uid: 'a2@fictif', debut: '20260612T223000Z', fin: '20260613T030000Z',
    summary: 'Salon fictif / Hall 1 / Stand 12 / Démontage', categories: 'Démontage',
    lieu: 'Parc des expositions fictif, hall 1, allée centrale, porte de livraison numéro 4',
    client: 'Agence fictive A', geo: '48.8566;2.3522',
  },
  {
    uid: 'a3@fictif', debut: '20260708T170000Z', fin: '20260709T010000Z',
    summary: 'Gala fictif / Prestation', categories: 'Prestation', lieu: 'Salle fictive', client: 'Client fictif A',
  },
  {
    uid: 'a4@fictif', debut: '20260802T220000Z', fin: '20260803T215959Z',
    summary: 'Autre / Indisponible sur demande de disponibilité', categories: 'Autre',
  },
  {
    uid: 'a5@fictif', debut: '20261116T030000Z', fin: '20261116T073000Z',
    summary: 'Congrès fictif / Installation', categories: 'Installation ', lieu: 'Centre fictif', client: 'Client fictif A',
  },
  {
    uid: 'a6@fictif', debut: '20261116T080000Z', fin: '20261116T170000Z',
    summary: 'Congrès fictif / Prestation', categories: 'Prestation', lieu: 'Centre fictif', client: 'Client fictif A',
  },
];

// Boîte B : « Demontage » sans accent, indisponibilité « Travail = INTERMITTENTS » en même temps qu'une date de la
// Boîte A, une date en conflit avec la Boîte A, une après moins de 11 h de repos, deux dates le même jour que la Boîte C.
export const EVENEMENTS_B = [
  {
    uid: 'b1@fictif', debut: '20260612T120000Z', fin: '20260612T200000Z',
    summary: 'Concert fictif / Installation', categories: 'Installation', lieu: 'Salle fictive B', client: 'Client fictif B',
  },
  {
    uid: 'b2@fictif', debut: '20260709T050000Z', fin: '20260709T100000Z',
    summary: 'Forum fictif / Demontage', categories: 'Demontage', lieu: 'Salle fictive B', client: 'Client fictif B',
  },
  {
    uid: 'b3@fictif', debut: '20260708T160000Z', fin: '20260709T020000Z',
    summary: 'Travail = INTERMITTENTS', categories: 'Travail = INTERMITTENTS',
  },
  {
    uid: 'b4@fictif', debut: '20260520T070000Z', fin: '20260520T100000Z',
    summary: 'Salon fictif 2 / Installation', categories: 'Installation', lieu: 'Salle fictive B', client: 'Client fictif B',
  },
  {
    uid: 'b5@fictif', debut: '20261029T060000Z', fin: '20261029T160000Z',
    summary: 'Séminaire fictif / Installation', categories: 'Installation', lieu: 'Salle fictive B', client: 'Client fictif B',
  },
];

// Boîte C : Livraison, Suivi de dossier, retour à la ligne nu dans une valeur (une indisponibilité et un client),
// « Autre » seul sur dix jours, minuit d'Eventsoft (23:59:59) en fin et en début de deux phases de travail.
export const EVENEMENTS_C = [
  {
    uid: 'c1@fictif', debut: '20260520T040000Z', fin: '20260520T060000Z',
    summary: 'Expo fictive / Livraison', categories: 'Livraison', lieu: 'Hall fictif C', client: 'Agence fictive C',
  },
  {
    uid: 'c4@fictif', debut: '20260521T080000Z', fin: '20260521T100000Z',
    summary: 'Expo fictive / Suivi de dossier', categories: 'Suivi de dossier', client: 'Agence fictive C\nService événements',
  },
  {
    uid: 'c2@fictif', debut: '20260619T220000Z', fin: '20260620T215959Z',
    summary: 'Autre / Indisponible sur la phase du 12/06/2026 sur la prestation Foire fictive\nsuite du texte', categories: 'Autre',
  },
  {
    uid: 'c3@fictif', debut: '20260901T120000Z', fin: '20260910T215959Z', summary: 'Autre', categories: 'Autre',
  },
  {
    uid: 'c5@fictif', debut: '20260920T160000Z', fin: '20260920T215959Z',
    summary: 'Soirée fictive / Prestation', categories: 'Prestation', lieu: 'Hall fictif C', client: 'Client fictif C',
  },
  {
    uid: 'c6@fictif', debut: '20260920T215959Z', fin: '20260921T020000Z',
    summary: 'Soirée fictive / Démontage', categories: 'Démontage', lieu: 'Hall fictif C', client: 'Client fictif C',
  },
  {
    uid: 'c7@fictif', debut: '20261020T060000Z', fin: '20261020T160000Z',
    summary: 'Expo fictive 2 / Installation', categories: 'Installation', lieu: 'Hall fictif C', client: 'Client fictif C',
  },
];

export const PLANNING_A = calendrier({ calname: 'EventSoft / Boîte A', evenements: EVENEMENTS_A });
export const PLANNING_B = calendrier({ calname: 'EventSoft / Boîte B', evenements: EVENEMENTS_B });
export const PLANNING_C = calendrier({ calname: 'EventSoft / Boîte C', evenements: EVENEMENTS_C });

export const NOMS_FICTIFS = { 'boite-a': 'Boîte A', 'boite-b': 'Boîte B', 'boite-c': 'Boîte C' };

// Relais simulé (lot 23c1) : adresse et jeton inventés, jamais ceux du vrai relais ; même comportement que relais/source.js
// (404 sans détail pour un jeton faux, 502 { boite, statut } pour une boîte en erreur).
export const ADRESSE_FICTIVE = 'https://relais.exemple.test';
export const JETON_FICTIF = 'jeton-fictif-de-l-appli-pour-les-tests-abcdefghij';
// Jeton Apple inventé (lot 23d) : abonnements Calendrier, jamais celui du vrai relais.
export const JETON_APPLE_FICTIF = 'jeton-fictif-apple-pour-les-tests-klmnopqrstuvwxyz';
// `devis` (lot 25e1) : enveloppe chiffrée rendue par GET /devis (texte), ou rien (204) tant qu'elle n'est pas donnée ;
// une fonction est relue à chaque appel.
export function relaisFictif({ reseau = false, jamais = false, statut = null, boites = {}, devis = null } = {}) {
  const appels = [];
  const textes = { 'boite-a': PLANNING_A, 'boite-b': PLANNING_B, 'boite-c': PLANNING_C };
  const reponse = (code, corps, type = 'application/json') => ({ ok: code >= 200 && code < 300, status: code, headers: { get: () => type }, text: async () => corps, json: async () => JSON.parse(corps) });
  async function fetch(url, options = {}) {
    appels.push({ url, options });
    if (jamais) {
      return new Promise((resolve, reject) => {
        options.signal?.addEventListener('abort', () => reject(new DOMException('Arrêt', 'AbortError')));
      });
    }
    if (reseau) throw new TypeError('Load failed');
    if (statut) return reponse(statut, 'Erreur', 'text/plain');
    if (options.headers?.Authorization !== `Bearer ${JETON_FICTIF}`) return reponse(404, 'Introuvable', 'text/plain');
    const chemin = url.slice(ADRESSE_FICTIVE.length);
    if (chemin === '/devis') {
      const enveloppe = typeof devis === 'function' ? devis() : devis;
      return enveloppe === null ? reponse(204, '') : reponse(200, enveloppe);
    }
    if (chemin === '/boites.json') return reponse(200, JSON.stringify(Object.entries(NOMS_FICTIFS).map(([id, nom]) => ({ id, nom }))));
    const m = /^\/ics\/([a-z0-9-]+)$/.exec(chemin);
    if (!m || !NOMS_FICTIFS[m[1]]) return reponse(404, 'Introuvable', 'text/plain');
    const regle = boites[m[1]] ?? {};
    if (regle.statut) return reponse(502, JSON.stringify({ boite: m[1], statut: regle.statut }));
    return reponse(200, regle.texte ?? textes[m[1]], 'text/calendar; charset=utf-8');
  }
  return { fetch, appels };
}

// Devis lus dans Eventsoft (étape 25, lot 25b), inventés : format de la spec 25, § 5.3 (référence, désignation,
// quantité « 26.0 » telle que lue, composant « * »), titres de section avec dimensions, note interne en titre,
// processeur dans la régie vidéo, postes par créneau (« JJ/MM ») en majuscules ou en casse mixte. Aucun nom réel.
const ligneDevis = (ref, designation, quantite, composant = false) => ({ ref, designation, quantite, composant });
export const DESIGNATIONS_FICTIVES = {
  upad26: 'DALLE LED UNILUMIN Pitch 2.6mm 500 x 500mm - 192 x 192 pixels',
  urm48: 'DALLE LED UNILUMIN Pitch 4.8mm 500 x 1000mm - 104 x 208 pixels',
  urm48demi: 'DEMI DALLE LED UNILUMIN Pitch 4.8mm 500 x 500mm - 104 x 104 pixels',
};
export const DEVIS_SALON = {
  idEventsoft: '000000101', nom: 'SALON FICTIF - HALL 1 - STAND 12', debut: '2026-06-12', fin: '2026-06-13',
  postes: [{ jour: '12/06', poste: 'TECHNICIEN MUR LED' }, { jour: '12/06', poste: 'Technicien mur LED' }, { jour: '13/06', poste: 'ASSISTANT MUR LED' }],
  sections: [
    { titre: 'ECRAN LED FOND DE SCENE L=4m H=3m', lignes: [ligneDevis('URMIII04', DESIGNATIONS_FICTIVES.urm48, '26.0'), ligneDevis('BUMP-FICT', '* Bumper fictif 1 m', '4.0', true)] },
    { titre: 'REGIE VIDEO', lignes: [ligneDevis('MCTRL660', 'Processeur NOVASTAR MCTRL660', '1.0'), ligneDevis('MEL-FICT', 'Mélangeur vidéo fictif', '1.0')] },
    { titre: 'ECLAIRAGE', lignes: [ligneDevis('PAR-FICT', 'Projecteur PAR LED fictif', '12.0')] },
    { titre: 'SONORISATION', lignes: [ligneDevis('ENC-FICT', 'Enceinte fictive', '4.0')] },
    { titre: 'STRUCTURE', lignes: [ligneDevis('PONT-FICT', 'Pont alu fictif 3 m', '6.0')] },
    { titre: 'HABILLAGE', lignes: [ligneDevis('PEND-FICT', 'Pendrillon noir fictif', '10.0')] },
    { titre: 'Note : à revoir le 03/11', lignes: [ligneDevis('ARM-FICT', 'Armoire électrique fictive 63A', '1.0')] },
    { titre: 'DIVERS', lignes: [ligneDevis('GAF-FICT', 'Gaffer fictif', '3.0')] },
  ],
  empreintes: { devis: 'empreinte-devis-fictive', personnel: 'empreinte-personnel-fictive' },
};
export const DEVIS_CONGRES = {
  idEventsoft: '000000102', nom: 'Congrès fictif', debut: '2026-11-16', fin: '2026-11-16',
  postes: [{ jour: '16/11', poste: 'Assistant Mur Led' }, { jour: '16/11', poste: 'Road 4h' }, { poste: 'TECHNICIEN VIDEO SV' }],
  sections: [
    { titre: 'ECRANS LATERAUX 2x L=2m H=1m', lignes: [ligneDevis('URMIII04', DESIGNATIONS_FICTIVES.urm48, '8.0')] },
    { titre: 'ECRAN CENTRAL L=4m H=2,5m', lignes: [ligneDevis('URMIII04', DESIGNATIONS_FICTIVES.urm48, '16.0'), ligneDevis('URMIII04-D', DESIGNATIONS_FICTIVES.urm48demi, '8.0')] },
    { titre: 'REGIE VIDEO', lignes: [ligneDevis('MCTRL4K', 'Processeur NOVASTAR MCTRL4K', '2.0')] },
  ],
  empreintes: { devis: 'empreinte-devis-fictive-2', personnel: 'empreinte-personnel-fictive-2' },
};

// Lecture du robot (lot 25e1), format de la spec 25, § 5.3 : boîte A lue (salon passé, congrès à venir), boîte B en
// erreur, boîte C lue avec un devis refusé au compte (poste seul).
export const DEVIS_EXPO = {
  idEventsoft: '000000301', nom: 'Expo fictive 2', debut: '2026-10-20', fin: '2026-10-20', postes: [{ jour: '20/10', poste: 'ASSISTANT LUMIERE' }],
  devisNonAutorise: true, sections: [], empreintes: { devis: '0000000000000000', personnel: '1111111111111111' },
};
export const LECTURE_DEVIS = {
  version: 1, lueLe: '2026-10-27T07:00:00Z',
  boites: [
    { id: 'boite-a', prestas: [DEVIS_SALON, DEVIS_CONGRES] },
    { id: 'boite-b', erreur: 'connexion-refusee', prestas: [] },
    { id: 'boite-c', prestas: [DEVIS_EXPO] },
  ],
};

// Enveloppe chiffrée comme par le robot (§ 5.4), scellée avec des clés dérivées données (celles du vecteur commun,
// tests/vecteur-chiffrement.json), sans passer par le code testé.
export async function scellerDevis(contenu, { cleEnc, cleMac }, version = 1) {
  const hex = (h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));
  const b64 = (o) => btoa(String.fromCharCode(...new Uint8Array(o)));
  const clair = typeof contenu === 'string' ? contenu : JSON.stringify(contenu);
  const iv = crypto.getRandomValues(new Uint8Array(16));
  const kEnc = await crypto.subtle.importKey('raw', hex(cleEnc), 'AES-CBC', false, ['encrypt']);
  const kMac = await crypto.subtle.importKey('raw', hex(cleMac), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const chiffre = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, kEnc, new TextEncoder().encode(clair)));
  const mac = await crypto.subtle.sign('HMAC', kMac, Uint8Array.from([version, ...iv, ...chiffre]));
  return JSON.stringify({ v: version, iv: b64(iv), chiffre: b64(chiffre), mac: b64(mac) });
}

// Électricité lue dans le devis (étape 29, lot 29a) : écritures relevées sur des devis réels du 30/11/2026 (spec de
// l'étape 29, § 3), sans leurs noms ni leurs références ; « fictif » ajouté là où le texte réel nommerait un modèle.
export const LIGNES_ELEC = {
  transfo: 'Transformateur d\'isolement fictif 20 KVA In / Out P1732A Tetra',
  transfo10: 'Transformateur d\'isolement fictif 10 KVA In / Out P17 32A Tetra',
  transfoSansP17: 'Transformateur fictif 20 KVA',
  transfoUsb: 'Transfo Alimentation 5v 10w USB-C fictif',
  armoire63: 'Armoire 63AT : Out 63T / 6 x 32 Mono / 2 x 32T / 6 x PC16 ARFICT63',
  armoire63Soca: 'Armoire 63AT : Out 63T 3 x B6 Soca419 ou Harting / 18 x PC16 diff. / ARFICT63AUTO',
  armoire32: 'Armoire 32AT : Out 32T / 3 x 32 Mono / 6 PC16 ARFICT32',
  armoire32Pc1: 'Armoire 32AT : Out 32T / 3 x 32 Mono / 6 PC1 ARFICT32',
  armoire125: 'Armoire 125AT : Out 125T / 3 x 32m / 4 x 32AT 2 x 63AT/ 6 x PC16 ARFICT125',
  ar63tet: 'AR63T/03 63tet > 2 x 32tet Champignon',
  ar32tet: 'AR32T/05 32tet > 1 x 32tet + 12 x PC16',
  armoireSansType: 'Armoire électrique fictive 63A',
  housse: 'Housse pour armoire 32 fictive',
  adaptateur: 'Adapt. P17 32A Tetra Male vers 63TF',
  kit: 'KIT 32 tétra',
  cable63: 'Câble P17 63A Tétra - 20m',
  cable32: 'Câble P17 32A Tétra - 10m',
  cable2: '2Câble P17 32A Tétra - 20m',
  cableMono: 'Câble P17 32A Mono - 5m',
  cableEpanoui: 'Cable P17 63A Tétra > épanoui',
  cableChevron: 'Cable P17 32A Tétra > 5m',
  boitierTri: 'Boîtier fictif 32A Tétra vers 6 x PC16',
  boitierTri4: 'Boitier fictif 32AT vers 4 x PC16',
  boitierMono: 'Boitier 32A Mono vers 6x PC 16A',
  boitierMonoColle: 'Boitier 32Mono /01 32m > 3 à 6 PC16 / boitie',
  alimMono: 'Alimentation 32A mono vers PC16',
  pieges: ['Boitier de presse 4x4 In / Out fictif', 'Boitier wifi CRMX fictif', 'Boitier splitter Speakon fictif', 'Boitier ceinture Freespeak fictif',
    'Boitier ceinture 32 canaux fictif', 'Crochet fictif + câble de terre 1m avec pc16 mâle', 'Câble d\'alimentation 1m Powercon fictif',
    'Câble d\'alimentation SHUKO fictif', 'Amplificateur de puissance 4x250W fictif'],
  cableTete: 'Cable d\'alimentation 10m powercon vers PC16',
  groupe: 'Groupe électrogène fictif 100 kVA',
  powerlock: 'Sortie Powerlock fictive 400A',
  socapex: 'Multipaire SOCAPEX fictive 6 circuits - 10 m',
};
// Presta fictive du lot 29a : un mur avec deux transfos 20 kVA (comme le cas réel du 01/12), une section d'énergie
// générale, une régie et un éclairage.
const lElec = (ref, designation, quantite) => ligneDevis(ref, designation, quantite);
export const DEVIS_ELEC = {
  idEventsoft: '000000401', nom: 'Soirée fictive électrique', debut: '2026-12-01', fin: '2026-12-01', postes: [{ jour: '01/12', poste: 'TECHNICIEN MUR LED' }],
  sections: [
    { titre: 'ECRAN FICTIF L=4m H=2m', lignes: [ligneDevis('URMIII04', DESIGNATIONS_FICTIVES.urm48, '16.0'), lElec('TRF-FICT', LIGNES_ELEC.transfo, '2.0'),
      lElec('TER-FICT', LIGNES_ELEC.pieges[5], '4.0'), lElec('ALIM-FICT', LIGNES_ELEC.pieges[6], '16.0')] },
    { titre: 'Energie fictive', lignes: [lElec('AR63-FICT', LIGNES_ELEC.armoire63, '2.0'), lElec('AR63S-FICT', LIGNES_ELEC.armoire63Soca, '2.0'),
      lElec('ADA-FICT', LIGNES_ELEC.adaptateur, '2.0'), lElec('AR32-FICT', LIGNES_ELEC.armoire32Pc1, '1.0'), lElec('SOC-FICT', LIGNES_ELEC.socapex, '4.0'),
      lElec('63T-FICT', LIGNES_ELEC.cable63, '4.0'), lElec('32T-FICT', LIGNES_ELEC.cable2, '3.0'), lElec('32M-FICT', LIGNES_ELEC.cableMono, '5.0'),
      lElec('B32M-FICT', LIGNES_ELEC.boitierMono, '8.0')] },
    { titre: 'REGIE VIDEO', lignes: [ligneDevis('MCTRL4K', 'Processeur NOVASTAR MCTRL4K', '2.0'), lElec('TRUE-FICT', 'Câble d\'alimentation TrueOne vers PC16A fictif', '1.0')] },
    { titre: 'ECLAIRAGE', lignes: [lElec('PAR-FICT', 'Projecteur PAR LED fictif', '6.0'), lElec('C32-FICT', 'Câble P17 32A Tétra - 10m pour mur LED fictif', '1.0'),
      lElec('C16-FICT', 'Câble P17 16A Mono - 5m pour PAR LED fictif', '2.0')] },
  ],
  empreintes: { devis: 'empreinte-devis-elec', personnel: 'empreinte-personnel-elec' },
};
