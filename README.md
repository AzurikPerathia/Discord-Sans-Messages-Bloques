# Discord sans messages bloqués

Masque les compteurs de messages bloqués et leur bouton **Montrer** dans le fil de discussion Discord. Dans une réponse à un message bloqué, il masque le bandeau de citation et garde la réponse visible. Le filtre utilise les blocages déjà configurés sur ton compte et s’applique automatiquement quand tu changes de salon.

Sur **Discord Windows avec BetterDiscord**, il masque aussi les comptes bloqués dans la liste des membres et sous les salons vocaux. Leur identifiant Discord sert à les reconnaître, même quand ils changent de pseudo.

## Installation

Télécharge `Discord-Sans-Messages-Bloques.zip` dans les [releases](../../releases/latest), puis extrais-le.

### Application Discord sur Windows

1. Installe [BetterDiscord](https://betterdiscord.app/) sur **Discord Stable** et ouvre Discord.
2. Dans **Paramètres utilisateur → BetterDiscord → Plugins**, clique sur **Ouvrir le dossier Plugins**.
3. Copie `Plugin-BetterDiscord/SansMessagesBloques.plugin.js` dans ce dossier.
4. Active **Sans messages bloqués** dans la liste des plugins. Recharge Discord si des groupes avaient déjà été ouverts.

### Chrome ou Edge

1. Ouvre `chrome://extensions` ou `edge://extensions`.
2. Active le **Mode développeur**, puis choisis **Charger l’extension non empaquetée**.
3. Sélectionne le dossier `Extension-Chrome-Edge` et recharge l’onglet Discord.

## Fonctionnement

Le filtre s’exécute localement. Il reconnaît les groupes et aperçus bloqués dans le fil et prend en charge les libellés français et anglais. L’extension Chrome et Edge couvre le fil de discussion. Discord conserve ses réglages de blocage et ses messages.

BetterDiscord est une modification non officielle du client. Consulte les [conditions d’utilisation de Discord](https://discord.com/terms) avant de l’installer.
