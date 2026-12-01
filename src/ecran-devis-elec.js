// Carte « Lu dans le devis » de l'onglet Élec (étape 29, lot 29b, spec § 7) : en tête des résultats d'un mur préparé
// depuis un devis (champ caché `devisElec` de form-elec). Arrivées lues et branchement à confirmer, puissance annoncée
// comparée au calcul, arrivées modifiées depuis le devis, boîtier refusé par la répartition ; rappels de la section et
// distribution générale repliée, relus dans la garde des devis (jamais exportée) ; sans garde, les valeurs neutres seules
// avec « Détail du devis absent de cet appareil ». Les textes viennent de `carteElec` (src/planning/devis-elec.js).

import { el } from './dom.js';
import { carteElec, TITRE_GENERALE } from './planning/devis-elec.js';
import { versArrivee } from './ecran-arrivees.js';

const CLASSES = { alerte: 'alerte', info: 'alerte alerte-info' };

// Arrivées d'Élec telles qu'elles se comparent au devis : arrivée 1 ({ type, intensiteA, branchement }), puis les cartes
// des arrivées ajoutées (saisies du champ `autresArrivees`, lues par `versArrivee`).
export function arriveesActuelles(arrivee1, saisies = []) {
  return [arrivee1, ...saisies.map(versArrivee)].map(({ type, intensiteA, branchement }) => ({ type, intensiteA, branchement }));
}

// Arrivée en boîtier que la répartition refuse (départs au-delà de 16 A, puissance utile trop forte, plus de lignes
// que de prises sur une phase), ou lignes sans place quand un boîtier a toutes ses prises d'une phase prises (2 lignes
// par phase avec 6 prises) : « branchement à confirmer » sur la carte (spec § 6).
export function boitierRefuse(repartition) {
  if (!repartition?.parArrivee) return false;
  const boitiers = repartition.parArrivee.filter((a) => a.branchement === 'boitier');
  return boitiers.some((a) => a.refus || !a.ok)
    || (repartition.refus ?? []).some((t) => /\(boîtier\) : /.test(t))
    || ((repartition.nonPlacees?.length ?? 0) > 0 && boitiers.some((a) => a.phases.some((p) => p.prisesLibres === 0)));
}

// Carte (section de résultats) ou null pour un mur sans `devisElec` ; `options` : ceux de `carteElec`.
export function carteDevisElec(devisElec, options = {}) {
  if (!devisElec) return null;
  const c = carteElec(devisElec, options);
  const ligne = ({ texte, genre }) => {
    if (CLASSES[genre]) return el('div', { class: CLASSES[genre] }, texte);
    return el('p', { class: genre === 'aide' ? 'note' : null }, texte);
  };
  return el('section', { class: 'bloc-resultats devis-elec' },
    el('h3', {}, 'Lu dans le devis'),
    ...c.lignes.map(ligne),
    c.generale.length
      ? el('details', { class: 'fiche devis-elec-generale' }, el('summary', {}, TITRE_GENERALE),
        el('ul', {}, ...c.generale.map((x) => el('li', { class: x.alerte ? 'devis-elec-alerte' : null }, x.texte))))
      : null);
}
