# Simulateur de facturation micro-entreprise

**[Ouvrir le simulateur en ligne](https://j-dubreuil.github.io/Simulateur-Revenu-net-ME/)**

Entrez le montant TTC que vous facturez chaque mois : le simulateur affiche ce qu'il vous reste après TVA et cotisations sociales, puis estime votre impôt sur le revenu, avec ou sans versement libératoire.

L'application tient dans un seul fichier, `index.html`, en HTML, CSS et JavaScript natifs. Elle n'a aucune dépendance, et le calcul se fait entièrement dans le navigateur.

## Utilisation

Le plus simple est d'utiliser la [version en ligne](https://j-dubreuil.github.io/Simulateur-Revenu-net-ME/). Pour une copie locale :

```bash
git clone https://github.com/j-dubreuil/Simulateur-Revenu-net-ME.git
cd Simulateur-Revenu-net-ME
```

Ouvrez ensuite `index.html` dans un navigateur. Il n'y a rien à installer ni à compiler.

## Paramètres

| Champ | Choix proposés | Par défaut |
| --- | --- | --- |
| Montant facturé | Montant mensuel TTC | 4 500 € |
| Nature d'activité | Prestation BNC, prestation BIC artisanale ou commerciale, vente de marchandises | BNC |
| Taux de cotisations | Voir ci-dessous | 25,6 % |
| TVA | 20 %, 10 %, 5,5 %, 0 % (franchise en base) | 20 % |
| ACRE | Non, −50 %, −25 % | Non |
| CFP (formation professionnelle) | 0,1 %, 0,2 %, 0,3 % | 0,2 % |
| Versement libératoire | Sans, avec | Sans |
| Situation | Seul(e), parent isolé, marié(e) ou pacsé(e) | Seul(e) |
| Enfants à charge | 0 à 5 | 0 |
| Autres revenus imposables du foyer | Montant annuel, après abattement de 10 % pour les salaires | 0 € |

Changer la nature d'activité met à jour tous les taux :

| Activité | Cotisations | CFP | Taxe consulaire | Abattement | Versement libératoire |
| --- | --- | --- | --- | --- | --- |
| Prestation BNC (libérale) | 25,6 % | 0,2 % | aucune | 34 % | 2,2 % |
| Prestation BIC artisanale | 21,2 % | 0,3 % | 0,48 % | 50 % | 1,7 % |
| Prestation BIC commerciale | 21,2 % | 0,1 % | 0,044 % | 50 % | 1,7 % |
| Vente de marchandises | 12,3 % | 0,1 % | 0,015 % | 71 % | 1 % |

Le taux de cotisations n'est modifiable qu'en BNC, notamment pour comparer avec le second semestre 2024 (23,1 %), 2025 (24,6 %) ou le calendrier initialement prévu (26,1 %). La CFP reste modifiable dans tous les cas.

Pour l'ACRE, la réduction est de 50 % pour une entreprise créée avant le 1er juillet 2026, et de 25 % à partir de cette date.

## Calcul

```text
CA HT       = montant TTC / (1 + taux de TVA)
TVA         = montant TTC − CA HT
Taux total  = taux de cotisations × (1 − réduction ACRE) + CFP + taxe consulaire
Cotisations = CA HT × taux total
Revenu net  = CA HT − cotisations
```

La réduction ACRE ne s'applique ni à la CFP ni à la taxe consulaire. Les montants annuels correspondent aux montants mensuels multipliés par 12.

### Exemple avec les valeurs par défaut

| | Par mois |
| --- | ---: |
| Montant facturé TTC | 4 500 € |
| TVA à reverser | 750 € |
| CA HT | 3 750 € |
| Cotisations et CFP (25,8 %) | 968 € |
| **Revenu net avant impôt** | **2 782 €** |

Les montants sont arrondis à l'euro, comme dans le simulateur. Le net affiché est obtenu par différence, pour que le total corresponde au montant TTC.

## Estimation de l'impôt

L'impôt affiché est celui dû à l'activité : l'impôt du foyer avec cette activité, moins son impôt sans elle.

- **Sans versement libératoire :** le CA HT annuel, diminué de l'abattement, s'ajoute aux autres revenus du foyer. Le barème progressif s'applique ensuite, avec le plafonnement du quotient familial et la décote.
- **Avec versement libératoire :** un taux fixe s'applique au CA HT. Le revenu de l'activité compte quand même pour fixer le taux d'imposition des autres revenus du foyer.

Avec les valeurs par défaut, l'impôt annuel est de 2 014 € sans versement libératoire et de 990 € avec. La page affiche toujours le montant de l'autre option, pour comparer.

Le barème utilisé est celui de 2026 (revenus de 2025). Le versement libératoire est réservé aux foyers dont le revenu fiscal de référence de l'avant-dernière année ne dépasse pas un plafond, fixé à 29 315 € par part pour une option en 2026. Le simulateur ne vérifie pas cette condition.

## Limites

Le simulateur ne prend pas en compte :

- les réductions et crédits d'impôt, la garde alternée et les demi-parts liées à une situation particulière (invalidité, ancien combattant…) ;
- la CFE ;
- les taux de taxe consulaire propres à l'Alsace-Moselle et à la vente artisanale, ni l'exonération sous 5 000 € de CA ;
- les charges professionnelles et la TVA déductible ;
- les professions libérales relevant de la Cipav, dont le taux est différent ;
- les activités mixtes et les plafonds de chiffre d'affaires.

Les résultats sont une estimation et ne remplacent ni une déclaration Urssaf ni l'avis d'un expert-comptable.

## Mettre à jour les taux

Les taux sont écrits directement dans `index.html`, à deux endroits à modifier ensemble :

- les listes `<select>` `taux`, `tva`, `acre` et `cfp`, pour les choix affichés ;
- les constantes `tauxByType` et `cfpDefaults` du script, pour les valeurs appliquées à chaque activité.

Chaque valeur de ces constantes doit exister dans la liste correspondante. Les autres taux ne figurent que dans le script : `consulaireByType`, `fiscalByType`, puis `TRANCHES`, `PLAFOND_DEMI_PART`, `PLAFOND_PARENT_ISOLE` et `DECOTE` pour l'impôt. Pensez aussi à relire les notes affichées sous les résultats. Les taux par défaut sont ceux de 2026.

Sources : [economie.gouv.fr](https://www.economie.gouv.fr/entreprises/gerer-sa-micro-entreprise/micro-entreprises-quel-est-le-montant-de-vos-cotisations-sociales), [Bpifrance Création](https://bpifrance-creation.fr/boiteaoutils/travailleurs-independants-cotisations-a-verser-debut-dactivite-regime-normal), [décret n° 2025-943](https://www.legifrance.gouv.fr/loda/id/JORFTEXT000052211971), [barème](https://www.service-public.gouv.fr/particuliers/vosdroits/F1419) et [calcul de l'impôt](https://www.justice.fr/fiche/impot-revenu-calcul-impot), [régimes micro](https://www.impots.gouv.fr/sites/default/files/media/3_Documentation/depliants/pro_fiche_regimes_reserves_aux_petites_entreprises_2026.pdf), [taxes consulaires](https://www.justice.fr/fiche/taxes-frais-chambre-consulaire-micro-entrepreneur).

## Tests

Les formules sont testées avec Node.js 20 ou plus récent, sans dépendance à installer :

```bash
node --test tests/calcul.test.mjs
```

## Licence

Projet distribué sous [licence MIT](LICENSE).
