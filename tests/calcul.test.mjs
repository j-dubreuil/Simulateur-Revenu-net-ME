// Teste les formules directement dans index.html, sans les recopier ici.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

const bloc = html.match(/DÉBUT DES CALCULS.*\n([\s\S]*?)\n.*FIN DES CALCULS/);
assert.ok(bloc, 'bloc de calcul introuvable dans index.html');
const { calculer, arrondir, impotBrut, apresDecote, calculerImpot } = new Function(
  `${bloc[1]}\nreturn { calculer, arrondir, impotBrut, apresDecote, calculerImpot };`,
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

// Montants publiés : service-public.gouv.fr pour les 30 000 €, baissemonimpot.fr (barème 2026)
// pour les foyers salariés, dont le revenu imposable est le salaire moins 10 %.
test("impôt du foyer conforme à des exemples publiés", () => {
  const impot = (revenu, situation, enfants) =>
    Math.round(apresDecote(impotBrut(revenu, situation, enfants), situation));
  assert.equal(impot(30000, 'seul', 0), 2104);
  assert.equal(impot(18000, 'seul', 0), 126);
  assert.equal(impot(36000, 'seul', 0), 3904);
  assert.equal(impot(63000, 'couple', 3), 1169);
  assert.equal(impot(34200, 'isole', 1), 861);
});

test('plafonnement du quotient familial', () => {
  proche(impotBrut(100000, 'couple', 0) - impotBrut(100000, 'couple', 1), 1807);
  proche(impotBrut(100000, 'seul', 0) - impotBrut(100000, 'isole', 2), 4262 + 1807);
});

const activite = { ca: 45000, abattement: 0.34, liberatoire: 0.022, autres: 0, situation: 'seul', enfants: 0 };

test("impôt de l'activité sans autre revenu", () => {
  const r = calculerImpot(activite);
  proche(r.imposable, 29700);
  proche(r.sans, 17979 * 0.11 + 121 * 0.3);
  proche(r.avec, 990);
});

test('abattement minimum de 305 €', () => {
  proche(calculerImpot({ ...activite, ca: 500 }).imposable, 195);
  proche(calculerImpot({ ...activite, ca: 0 }).imposable, 0);
});

test("le versement libératoire relève le taux des autres revenus", () => {
  const r = calculerImpot({ ...activite, autres: 40000 });
  const foyer = impotBrut(69700, 'seul', 0);
  proche(r.sans, foyer - impotBrut(40000, 'seul', 0));
  proche(r.avec, 990 + (foyer * 40000) / 69700 - impotBrut(40000, 'seul', 0));
});

test('aucune activité, aucun impôt ajouté', () => {
  const r = calculerImpot({ ...activite, ca: 0, autres: 40000 });
  proche(r.sans, 0);
  proche(r.avec, 0);
});
