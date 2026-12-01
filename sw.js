// Service worker : l'appli marche hors ligne. Chaque fichier de l'appli est servi depuis le cache, puis
// vérifié en arrière-plan ; si un fichier a changé, le navigateur va chercher la nouvelle version de l'appli entière
// (jamais un fichier rangé seul : une mise à jour coupée en route mélangerait deux versions, incident du 10/10/2026).
// La page de tests lit toujours les derniers fichiers. Ajouter ici tout nouveau fichier de l'appli (test D23).
// Chaque publication qui change un fichier de l'appli change VERSION et EMPREINTE (test N8) : ce fichier change
// donc aussi, le navigateur installe la nouvelle version d'un bloc (tous les fichiers dans un cache neuf),
// supprime l'ancien cache et la page propose de recharger.

const VERSION = 69;
const EMPREINTE = '076e5fa63b51b02311f9654ce0cae0786f6a142611e2d9256b93dfb539edee16';
const CACHE = `mur-led-v${VERSION}`;
const FICHIERS = [
  './',
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'src/app.js',
  'src/calculs.js',
  'src/calculs/commun.js',
  'src/calculs/valeurs-sourcees.js',
  'src/calculs/mur.js',
  'src/calculs/morceaux.js',
  'src/calculs/forme-reelle.js',
  'src/calculs/mur-zones.js',
  'src/calculs/capacites.js',
  'src/calculs/ports.js',
  'src/calculs/decoupage.js',
  'src/calculs/processeur.js',
  'src/calculs/elec.js',
  'src/calculs/poids.js',
  'src/calculs/pixel-map.js',
  'src/calculs/config-imposee.js',
  'src/calculs/cablage.js',
  'src/calculs/arrivees.js',
  'src/calculs/distribution.js',
  'src/calculs/materiel.js',
  'src/calculs/stock.js',
  'src/calculs/canvas.js',
  'src/calculs/regies.js',
  'src/calculs/chaine-schema.js',
  'src/configuration.js',
  'src/contenu.js',
  'src/copie.js',
  'src/couleurs.js',
  'src/dessin-schema.js',
  'src/dom.js',
  'src/ecran-base.js',
  'src/ecran-canvas.js',
  'src/ecran-data.js',
  'src/ecran-depannage.js',
  'src/ecran-arrivees.js',
  'src/ecran-devis-elec.js',
  'src/ecran-elec.js',
  'src/ecran-forme.js',
  'src/ecran-mire.js',
  'src/pourquoi.js',
  'src/prestas.js',
  'src/prestas-appareil.js',
  'src/terrain.js',
  'src/ecran-prestas.js',
  'src/entrainement.js',
  'src/ecran-entrainement.js',
  'src/ecran-apprendre.js',
  'src/look.js',
  'src/ecran-materiel.js',
  'src/fiches-metier.js',
  'src/ecran-fiches.js',
  'src/pdf.js',
  'src/ecran-mur.js',
  'src/ecran-planning.js',
  'src/ecran-poids.js',
  'src/ecran-schema.js',
  'src/export.js',
  'src/fiches.js',
  'src/format.js',
  'src/manques.js',
  'src/mire.js',
  'src/montage.js',
  'src/novalct.js',
  'src/ecran-novalct.js',
  'src/ecran-terrain.js',
  'src/connexion.js',
  'src/ecran-connexion.js',
  'src/onglets.js',
  'src/rappels.js',
  'src/reglages.js',
  'src/reponse.js',
  'src/ecran-resume.js',
  'src/resumes.js',
  'src/secours.js',
  'src/stockage.js',
  'src/zones.js',
  'src/planning/ics.js',
  'src/planning/journees.js',
  'src/planning/reglages.js',
  'src/planning/relais.js',
  'src/planning/affichage.js',
  'src/planning/sauvegarde.js',
  'src/planning/devis.js',
  'src/planning/devis-elec.js',
  'data/dalles.json',
  'data/processeurs.json',
  'data/connectique.json',
  'data/regies.json',
  'data/melangeurs.json',
  'data/convertisseurs.json',
  'data/serveurs.json',
  'data/switches.json',
  'data/depannage.json',
  'data/mise-en-service.json',
  'data/fiche-contenu.json',
  'data/pourquoi.json',
  'data/pourquoi-liens.json',
  'data/entrainement.json',
  'icones/icone.svg',
  'icones/icone-180.png',
  'icones/icone-192.png',
  'icones/icone-512.png',
  'icones/icone-masquable-512.png',
  'icones/icone-180-clair.png',
  'icones/icone-180-anthracite.png',
  'icones/icone-180-acier.png',
  'icones/icone-180-nuit.png',
  'icones/icone-180-violet.png',
  'apple-touch-icon.png',
  'apple-touch-icon-precomposed.png',
];

const portee = new URL(self.registration.scope);
const adresses = new Set(FICHIERS.map((f) => new URL(f, portee).href));

self.addEventListener('install', (evenement) => {
  evenement.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(FICHIERS.map((f) => new Request(new URL(f, portee), { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (evenement) => {
  evenement.waitUntil((async () => {
    const anciens = (await caches.keys()).filter((c) => c !== CACHE);
    await Promise.all(anciens.map((c) => caches.delete(c)));
    await self.clients.claim();
    // Mise à jour (un ancien cache existait) : les pages ouvertes affichent « Recharger ».
    if (anciens.length > 0) {
      for (const page of await self.clients.matchAll({ type: 'window' })) page.postMessage({ type: 'nouvelle-version', version: VERSION });
    }
  })());
});

// Version demandée par la page (bloc de la mire de mapping) : celle de ce cache, une seule source.
self.addEventListener('message', (evenement) => {
  if (evenement.data?.type === 'version') evenement.ports[0]?.postMessage({ version: VERSION });
});

self.addEventListener('fetch', (evenement) => {
  const requete = evenement.request;
  if (requete.method !== 'GET') return;
  const url = new URL(requete.url);
  url.search = '';
  url.hash = '';
  if (!adresses.has(url.href)) return;
  evenement.respondWith(repondre(evenement, url.href));
});

async function pourLesTests(evenement) {
  if (!evenement.clientId) return false;
  const client = await self.clients.get(evenement.clientId);
  return Boolean(client) && new URL(client.url).pathname.endsWith('/tests.html');
}

async function repondre(evenement, adresse) {
  const cache = await caches.open(CACHE);
  if (await pourLesTests(evenement)) {
    try {
      return await fetch(adresse, { cache: 'no-store' });
    } catch (erreur) {
      return (await cache.match(adresse)) ?? Response.error();
    }
  }
  const enCache = await cache.match(adresse);
  if (enCache) {
    evenement.waitUntil(verifier(cache, adresse, enCache.clone()));
    return enCache;
  }
  return (await verifier(cache, adresse, null)) ?? Response.error();
}

// Télécharge la dernière version d'un fichier. Absent du cache : il y est rangé. Différent de celui du cache : rien
// n'est rangé, le navigateur va chercher le nouveau sw.js, qui installe tous les fichiers d'un bloc puis propose de
// recharger (activate).
async function verifier(cache, adresse, ancienne) {
  let reponse;
  try {
    reponse = await fetch(adresse, { cache: 'no-cache' });
  } catch (erreur) {
    return null; // hors ligne : le cache suffit
  }
  if (!reponse.ok) return ancienne ? null : reponse;
  if (!ancienne) {
    await cache.put(adresse, reponse.clone());
    return reponse;
  }
  const [avant, apres] = await Promise.all([ancienne.arrayBuffer(), reponse.clone().arrayBuffer()]);
  if (!memesOctets(avant, apres)) {
    try {
      await self.registration.update();
    } catch (erreur) {
      // sw.js injoignable (réseau coupé) : la version en cache reste entière ; nouvel essai à la prochaine ouverture.
    }
  }
  return reponse;
}

function memesOctets(a, b) {
  if (a.byteLength !== b.byteLength) return false;
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  for (let i = 0; i < x.length; i += 1) if (x[i] !== y[i]) return false;
  return true;
}
