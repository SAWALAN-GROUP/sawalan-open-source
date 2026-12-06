# Vérifications manuelles

Ouvrir `index.html` dans un navigateur récent, sans installation ni serveur.

1. Ajouter une recette de 100000 GNF : le total des recettes et le solde doivent afficher 100000 GNF.
2. Ajouter une dépense de 25000 GNF : le total des dépenses doit afficher 25000 GNF et le solde 75000 GNF.
3. Filtrer les recettes puis les dépenses : seules les opérations correspondantes doivent apparaître.
4. Actualiser la page : les opérations doivent rester présentes dans le même navigateur.
5. Exporter en CSV : le fichier doit contenir les opérations avec leurs dates, descriptions, types et montants.
6. Supprimer une opération : les totaux doivent être recalculés.
7. Effacer toutes les données : après confirmation, l'historique doit être vide et les totaux à zéro.
8. Saisir une description contenant des caractères HTML : elle doit s'afficher comme du texte et ne pas être interprétée comme du code.

Les données sont stockées localement dans le navigateur. Effacer les données du site dans les paramètres du navigateur les supprimera également.

## Tests automatisés

Les tests de navigateur couvrent les parcours essentiels : calcul des recettes et dépenses, filtres, conservation des données après actualisation, affichage sûr des descriptions, export CSV et suppression d'une opération.

Pour les exécuter localement :

```bash
npm install
npx playwright install chromium
npm test
```

GitHub Actions exécute automatiquement ces vérifications à chaque push sur `main` et à chaque pull request vers `main`. Consultez l'onglet **Actions** du dépôt pour connaître le résultat du dernier passage.
