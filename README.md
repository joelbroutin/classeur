# Classeur

Le registre des produits chimiques des TPE et PME : garages, salons de coiffure, pressings, ateliers, laboratoires de lycée.

- **Inventaire** par local et par emplacement, avec stock, consommation annuelle, péremption.
- **Étiquetage CLP** : on coche les mentions H de la FDS, Classeur en déduit les pictogrammes (avec les règles de priorité) et la mention d'avertissement.
- **Fiches de données de sécurité** : date de révision, PDF joint (stocké dans le navigateur), alerte si la fiche manque ou a plus de 3 ans.
- **Stockage** : incompatibilités détectées par emplacement (inflammables et comburants, acides et bases, toxiques et CMR hors armoire fermée, liquides inflammables hors armoire adaptée, corrosifs sans rétention).
- **Évaluation du risque chimique** : méthode simplifiée inspirée de la hiérarchisation des risques potentiels de l'INRS (classe de danger × classe d'exposition), plan d'action avec responsables et échéances.
- **Documents** : rapport PDF à joindre au document unique, registre en CSV, étiquettes de transvasement en PDF.

Démo : un garage fictif à Boulogne-sur-Mer, avec des produits et des marques inventés. Les données restent dans le navigateur (localStorage et IndexedDB) ; sauvegarde et import en JSON.

Outil d'aide à l'organisation : il ne remplace ni la FDS du fournisseur ni l'évaluation au poste de travail.

## Développement

```bash
npm install
npm test
npm run dev
npm run build   # dist/ servi sur https://joelbroutin.fr/classeur/
```

Vite + TypeScript sans framework, pdf-lib, Vitest.
