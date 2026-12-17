// Teste les formules directement dans index.html, sans les recopier ici.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

/** Extrait une fonction du script de la page ; sa fin est la première accolade indentée de 2 espaces. */
function extraire(nom) {
  const code = html.match(new RegExp(`^  function ${nom}\\([\\s\\S]*?^  }$`, 'm'));
  assert.ok(code, `fonction ${nom} introuvable dans index.html`);
  return new Function(`${code[0]}\nreturn ${nom};`)();
}

const calculer = extraire('calculer');
const arrondir = extraire('arrondir');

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
