// Teste les formules directement dans index.html, sans les recopier ici.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

const bloc = html.match(/DÉBUT DES CALCULS.*\n([\s\S]*?)\n.*FIN DES CALCULS/);
assert.ok(bloc, 'bloc de calcul introuvable dans index.html');
const { calculer, arrondir, bareme, calculerImpot } = new Function(
  `${bloc[1]}\nreturn { calculer, arrondir, bareme, calculerImpot };`,
)();

const base = { ttc: 4500, taux: 0.256, cfp: 0.002, tva: 0.2, acre: 0 };
const proche = (reel, attendu) =>
  assert.ok(Math.abs(reel - attendu) < 1e-6, `${reel} au lieu de ${attendu}`);

test('valeurs par défaut en BNC', () => {
  const r = calculer(base);
  proche(r.caHT, 3750);
  proche(r.tva, 750);
  proche(r.cotisations, 967.5);
  proche(r.net, 2782.5);
});

test('franchise de TVA', () => {
  const r = calculer({ ...base, tva: 0 });
  proche(r.tva, 0);
  proche(r.caHT, 4500);
  proche(r.net, 3339);
});

test("l'ACRE ne réduit pas la CFP", () => {
  proche(calculer({ ...base, acre: 0.5 }).tauxTotal, 0.13);
  proche(calculer({ ...base, acre: 0.25 }).tauxTotal, 0.194);
});

test('montant nul', () => {
  const r = calculer({ ...base, ttc: 0 });
  proche(r.net, 0);
});

test('arrondi des valeurs par défaut', () => {
  assert.deepEqual(arrondir(calculer(base)), {
    ttc: 4500, tva: 750, caHT: 3750, cotisations: 968, net: 2782,
  });
});

test('les montants arrondis redonnent toujours le total TTC', () => {
  for (let ttc = 0; ttc <= 10000; ttc += 37) {
    for (const tva of [0, 0.055, 0.1, 0.2]) {
      for (const mois of [1, 12]) {
        const r = arrondir(calculer({ ...base, ttc, tva }), mois);
        assert.equal(r.net + r.cotisations + r.tva, r.ttc);
        assert.equal(r.ttc, ttc * mois);
      }
    }
  }
});

test('la taxe consulaire s\'ajoute aux cotisations', () => {
  const r = calculer({ ttc: 4500, taux: 0.212, cfp: 0.003, tva: 0.2, acre: 0.5, consulaire: 0.0048 });
  proche(r.tauxTotal, 0.1138);
});

// Montants publiés pour une personne seule : service-public.gouv.fr pour les 30 000 €,
// baissemonimpot.fr (barème 2026) pour les salaires de 20 000 et 40 000 €, moins 10 %.
test('barème conforme à des exemples publiés', () => {
  assert.equal(Math.round(bareme(30000)), 2104);
  assert.equal(Math.round(bareme(18000)), 126);
  assert.equal(Math.round(bareme(36000)), 3904);
});

test('tranches hautes et revenu non imposable', () => {
  proche(bareme(11600), 0);
  proche(bareme(200000), 17979 * 0.11 + 54998 * 0.3 + 97340 * 0.41 + 18083 * 0.45);
});

const activite = { ca: 45000, abattement: 0.34, liberatoire: 0.022 };

test('impôt sans et avec versement libératoire', () => {
  const r = calculerImpot(activite);
  proche(r.imposable, 29700);
  proche(r.sans, 17979 * 0.11 + 121 * 0.3);
  proche(r.avec, 990);
});

test('abattement minimum de 305 €', () => {
  proche(calculerImpot({ ...activite, ca: 500 }).imposable, 195);
  proche(calculerImpot({ ...activite, ca: 0 }).imposable, 0);
});
