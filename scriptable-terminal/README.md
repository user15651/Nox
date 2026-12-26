# Terminal Scriptable

Widget d’actualités financières pour **Scriptable** sur iPhone, avec un style terminal de trading.

## Fichiers

- `terminal.js` : script Scriptable complet, sans dépendance.
- `tests/terminal.test.js` : tests des fonctions avec Node.js.
- `config.example.json` : exemple de configuration locale.

## Installation sur iPhone

1. Installe l’application **Scriptable** depuis l’App Store.
2. Crée un script nommé **terminal** dans Scriptable.
3. Copie le contenu de `terminal.js` dans ce script.
4. Exécute le script une fois dans Scriptable.
5. Ajoute un widget **Scriptable** à l’écran d’accueil, puis choisis le script **terminal**.

Le nom du script doit rester **terminal**, car le bouton d’actualisation utilise cette adresse :
`scriptable://run?name=terminal`.

## Configuration

Les réglages principaux sont en haut de `terminal.js` :

- nom affiché : `irrealism` ;
- signature : `@sockrfj`, avec ouverture de `https://x.com/sockrfj` ;
- valeurs suivies : Air Liquide, ASML, Pasqal, STMicroelectronics, Netflix, Tesla, Reddit et SpaceX ;
- couleurs, flux RSS, requêtes Bing et cryptos BTC, ETH, SOL.

Les actualités qui mentionnent une valeur suivie passent en vert.

### Traduction Mistral

La traduction automatique utilise l’API Mistral. Pour l’activer, crée dans le dossier de documents de
Scriptable un fichier nommé `terminal.config.json` :

```json
{
  "mistralApiKey": "TA_CLE_API",
  "translationModel": "mistral-small-latest"
}
```

Ne commite jamais ce fichier et ne partage pas ta clé. Sans clé API, le widget n’affiche que les titres
identifiés comme français et ignore les autres au lieu de montrer un titre non traduit. Les titres sont
regroupés par lot de 48 pour limiter les appels à l’API.

## Actualisation

Le script demande une actualisation après 5 minutes. iOS et Scriptable contrôlent toutefois le moment
réel du rafraîchissement en arrière-plan. Les titres déjà affichés sont conservés dans
`terminal.cache.json` pour éviter les doublons.

## Tests

Depuis la racine du dépôt :

```bash
node --test scriptable-terminal/tests/terminal.test.js
```

Les tests ne nécessitent aucune dépendance et ne font aucun appel réseau. Le rendu visuel et la
connexion aux flux doivent encore être vérifiés dans Scriptable sur iPhone.
