# 🍺 Architecture — Application de Gestion de Bar (Portable USB, Windows)

> **Objectif** : Application React + backend Node.js, exportable sur clef USB, exécutable sur **n'importe quel PC Windows sans Node.js ni npm préinstallé**, avec base de données SQLite locale embarquée.

---

## 1. Contraintes & Enjeux Techniques

| Contrainte                           | Impact architectural                                    |
| ------------------------------------ | ------------------------------------------------------- |
| Portable sur USB                     | Pas d'installation système requise                      |
| Windows uniquement                   | Un seul binaire Node à embarquer : `node.exe` win32-x64 |
| Pas de Node/npm sur la machine cible | Le runtime Node.js est **embarqué** dans le dossier USB |
| BDD locale                           | Fichier SQLite, pas de serveur externe                  |
| React en frontend                    | Build statique servi par Express                        |
| Lancement simple                     | Double-clic sur un `.bat` ou un `.exe`                  |

---

## 2. Choix de la Base de Données : **SQLite** ✅

### Pourquoi SQLite et pas PostgreSQL/MySQL ?

- **Zéro serveur** : SQLite est un simple fichier `.db`, pas un service Windows à installer
- **Portable** : le fichier `.db` voyage avec l'app sur la clef USB
- **Performant** pour un usage bar (dizaines de transactions simultanées max)
- **Sauvegarde triviale** : copier le fichier = backup complet
- **Pas de droits admin** requis sur la machine cible

### Librairie recommandée

```
better-sqlite3
```

- API synchrone (idéal avec Express.js)
- Performances excellentes
- Le binaire natif `.node` est précompilé **pour Windows x64** et embarqué dans `node_modules/` — aucune compilation nécessaire sur la machine cible

### Structure du fichier DB

```
bar-app/
  └── app/data/
        └── bar.db        ← créé automatiquement au 1er lancement
```

---

## 3. Choix du Backend : **Express.js** ✅ (pas Next.js)

### Pourquoi pas Next.js ?

Next.js est pensé pour le **cloud** (Vercel). En contexte portable Windows :

- Dépendances lourdes (~50 Mo inutiles)
- Le mode `standalone` génère des fichiers épars difficiles à packager
- Gestion complexe des binaires natifs SQLite selon l'environnement

### Recommandation : Express.js + React (Vite)

```
Frontend  →  React 18 + Vite   (build statique servi par Express)
Backend   →  Express.js  avec typescript  (API REST + serveur des fichiers statiques)
BDD       →  SQLite via better-sqlite3
Runtime   →  node.exe embarqué  (win32-x64, dans le dossier /node/)
```

Express sert à la fois l'API et les fichiers `dist/` du frontend React. Un seul processus, un seul port.

---

## 4. Architecture des Dossiers (sur la clef USB)

```
bar-app/                              ← racine de la clef USB
│
├── node/
│   └── node.exe                      ← runtime Node.js 20 LTS, win32-x64 (~30 Mo)
│
├── app/
│   ├── server/                       ← backend Express
│   │   ├── index.js                  ← point d'entrée (lance le serveur)
│   │   ├── routes/
│   │   │   ├── produits.js
│   │   │   ├── commandes.js
│   │   │   ├── tables.js
│   │   │   └── caisse.js
│   │   ├── db/
│   │   │   ├── init.js               ← crée bar.db et les tables si absents
│   │   │   └── queries.js            ← requêtes SQL réutilisables
│   │   └── node_modules/             ← dépendances (express, better-sqlite3...)
│   │       └── better-sqlite3/
│   │           └── build/Release/
│   │               └── better_sqlite3.node   ← binaire natif win32-x64 précompilé
│   │
│   ├── client/
│   │   └── dist/                     ← build Vite (HTML + JS + CSS statiques)
│   │       ├── index.html
│   │       └── assets/
│   │
│   └── data/
│       └── bar.db                    ← base SQLite (générée au 1er lancement)
│
├── LANCER.bat                        ← double-clic pour démarrer l'application
└── README.txt
```

---

## 5. Embarquer Node.js sur Windows

### Méthode retenue : binaire `node.exe` officiel

Télécharger **Node.js 20 LTS** en version **Windows x64 — binaire standalone** depuis :
`https://nodejs.org/en/download` → choisir "Windows Binary (.zip)" → extraire uniquement `node.exe`

Pas d'installeur, pas de droits admin. Un seul fichier de ~30 Mo.

### Script de lancement : `LANCER.bat`

```bat
@echo off
TITLE Bar App
SET APP_DIR=%~dp0

:: Vérifie si le port 3001 est déjà utilisé
netstat -an | find "3001" | find "LISTENING" >nul
IF %ERRORLEVEL%==0 (
    echo Le port 3001 est deja occupe. Ferme l'instance precedente.
    pause
    exit /b
)

:: Lance le serveur Node en arrière-plan
start /B "" "%APP_DIR%node\node.exe" "%APP_DIR%app\server\index.js"

:: Attend que le serveur soit prêt
timeout /t 2 /nobreak >nul

:: Ouvre le navigateur par défaut
start "" "http://localhost:3001"

echo Application lancee sur http://localhost:3001
echo Ferme cette fenetre pour arreter le serveur.
pause
```

### Option avancée : compiler en `.exe` unique avec PKG

Si l'on veut un **seul fichier exécutable** sans dossier `/node/` :

```bash
# Sur la machine de développement
npm install -g pkg
pkg app/server/index.js --targets node20-win-x64 --output bar-app.exe
```

✅ Avantage : distribution ultra-simple, un seul `.exe` à copier  
⚠️ Contrainte : `better-sqlite3` (addon natif) doit être déclaré dans `package.json` via `pkg.assets` :

```json
{
  "pkg": {
    "assets": [
      "node_modules/better-sqlite3/build/Release/better_sqlite3.node",
      "app/client/dist/**/*"
    ],
    "targets": ["node20-win-x64"]
  }
}
```

---

## 6. Schéma de la Base de Données

```sql
-- Initialisation automatique au 1er lancement (db/init.js)

CREATE TABLE IF NOT EXISTS produits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  categorie TEXT,           -- 'biere', 'cocktail', 'soft', 'snack'
  prix_vente REAL NOT NULL,
  prix_achat REAL,
  stock INTEGER DEFAULT 0,
  actif INTEGER DEFAULT 1   -- 0 = archivé
);

CREATE TABLE IF NOT EXISTS tables_bar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  numero TEXT NOT NULL,     -- 'T1', 'Terrasse 3', etc.
  statut TEXT DEFAULT 'libre'  -- 'libre', 'occupee', 'reservee'
);

CREATE TABLE IF NOT EXISTS commandes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  table_id INTEGER REFERENCES tables_bar(id),
  ouverte_a DATETIME DEFAULT CURRENT_TIMESTAMP,
  fermee_a DATETIME,
  statut TEXT DEFAULT 'ouverte',  -- 'ouverte', 'payee', 'annulee'
  total REAL DEFAULT 0,
  mode_paiement TEXT              -- 'especes', 'carte', 'mixte'
);

CREATE TABLE IF NOT EXISTS lignes_commande (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  commande_id INTEGER REFERENCES commandes(id),
  produit_id INTEGER REFERENCES produits(id),
  quantite INTEGER NOT NULL,
  prix_unitaire REAL NOT NULL,    -- prix figé au moment de la commande
  note TEXT                       -- 'sans glace', 'bien frais', etc.
);

CREATE TABLE IF NOT EXISTS mouvements_caisse (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,             -- 'vente', 'entree_manuelle', 'sortie_manuelle'
  montant REAL NOT NULL,
  commande_id INTEGER,
  note TEXT,
  cree_a DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 7. API Express — Routes Principales

```
GET    /api/produits                      → liste des produits actifs
POST   /api/produits                      → créer un produit
PUT    /api/produits/:id                  → modifier un produit
DELETE /api/produits/:id                  → archiver un produit

GET    /api/tables                        → état de toutes les tables
POST   /api/commandes                     → ouvrir une commande
GET    /api/commandes/:id                 → détail d'une commande
POST   /api/commandes/:id/lignes          → ajouter un produit à la commande
PUT    /api/commandes/:id/payer           → encaisser et fermer la commande
DELETE /api/commandes/:id/lignes/:ligneId → retirer une ligne

GET    /api/caisse/journee                → total encaissé aujourd'hui
GET    /api/stats/ventes                  → ventes par produit / période
```

---

## 8. Stack Frontend React

```
React 18 + Vite
├── react-router-dom v6     → navigation entre les vues
├── zustand                 → état global (commande en cours, tables)
├── fetch natif             → appels vers l'API Express locale
└── tailwindcss             → styles utilitaires
```

### Vues principales

```
/                   → Dashboard (plan de salle, statut des tables)
/table/:id          → Vue table (commande en cours, ajout de produits)
/caisse             → Encaissement
/produits           → Gestion de la carte boissons
/stock              → Suivi des stocks
/stats              → Rapports de vente
/parametres         → Configuration (nom du bar, TVA, etc.)
```

---

## 9. Workflow de Développement

```bash
# 1. Développement (sur la machine de dev, Node installé normalement)
cd app/server && node index.js        # backend Express sur :3001
cd app/client && npx vite             # frontend Vite sur :5173 (proxy → :3001)

# 2. Build du frontend
cd app/client && npx vite build       # génère app/client/dist/

# 3. Express sert le build statique en production
# Dans server/index.js :
app.use(express.static(path.join(__dirname, '../client/dist')))
app.get('*', (req, res) =>
  res.sendFile(path.join(__dirname, '../client/dist/index.html')))

# 4. Packaging USB Windows
# a) Télécharger node.exe (win32-x64) → placer dans bar-app/node/
# b) Copier app/ avec node_modules/ installés sur Windows (npm install --omit=dev)
# c) Vérifier la présence de better_sqlite3.node dans build/Release/
# d) Tester sur une VM Windows sans Node installé
```

---

## 10. Feuille de Route — Étapes de Développement

### Phase 1 — Fondations (Semaine 1-2)

- [ ] Initialiser le projet Express + Vite
- [ ] Configurer `better-sqlite3` et écrire `db/init.js`
- [ ] Créer les routes API CRUD produits et tables
- [ ] Tester le lancement avec `node.exe` embarqué sur Windows

### Phase 2 — Core Métier (Semaine 3-4)

- [ ] Vue plan de salle (statut des tables en temps réel)
- [ ] Ouverture / modification / fermeture de commandes
- [ ] Ajout / suppression de produits dans une commande
- [ ] Encaissement (espèces / carte / mixte)
- [ ] Décrément automatique du stock à la vente

### Phase 3 — Caisse & Stats (Semaine 5)

- [ ] Rapport journalier (total, détail par mode de paiement)
- [ ] Statistiques par produit et par catégorie
- [ ] Export CSV des ventes

### Phase 4 — Packaging Windows (Semaine 6)

- [ ] Script `LANCER.bat` finalisé (vérification port, ouverture navigateur)
- [ ] Test complet sur une machine Windows vierge (sans Node)
- [ ] Évaluer l'option PKG (`.exe` unique) si distribution simplifiée souhaitée
- [ ] Rédiger le `README.txt` utilisateur

---

## 11. Points de Vigilance (Windows)

> ⚠️ **Binaire natif SQLite** : `better-sqlite3` inclut un fichier `better_sqlite3.node` compilé pour **win32-x64**. Le `npm install` doit être fait sur une machine Windows — jamais sur Mac/Linux. Les `node_modules/` sont ensuite copiés tels quels sur la clef USB.

> ⚠️ **Port déjà utilisé** : Le `.bat` vérifie que le port 3001 est libre. En cas de crash précédent laisser un process actif, ajouter `taskkill /F /IM node.exe` en début de script (optionnel mais pratique en bar).

> ⚠️ **Chemins Windows** : Toujours utiliser `path.join(__dirname, ...)` dans le code Node. Ne jamais coder de chemins en dur avec `/` ou `\`.

> ⚠️ **Antivirus** : Certains antivirus Windows bloquent `node.exe` ou un `.exe` PKG non signé au premier lancement. Prévoir une note dans le README pour autoriser l'exécutable dans Windows Defender.

> ⚠️ **Vitesse de la clef USB** : SQLite écrit sur le disque à chaque transaction. Privilégier une clef USB 3.0 rapide — ou mieux, copier le dossier `bar-app/` sur le bureau du PC avant de lancer, et ne garder la clef que pour le transport.

---

## Résumé des Choix Technologiques

| Composant        | Choix                         | Raison                                            |
| ---------------- | ----------------------------- | ------------------------------------------------- |
| Frontend         | React 18 + Vite               | Léger, build statique, standard                   |
| Backend          | Express.js                    | Simple, portable, zéro abstraction inutile        |
| Base de données  | SQLite                        | Fichier local, zéro serveur, parfait pour USB     |
| Driver SQL       | better-sqlite3                | Synchrone, binaire win32-x64 embarquable          |
| Runtime          | node.exe (win32-x64) embarqué | Aucune installation requise sur le PC cible       |
| Lancement        | LANCER.bat                    | Double-clic, ouverture auto du navigateur         |
| Packaging avancé | PKG (optionnel)               | Un seul `.exe` si distribution encore plus simple |
| État global      | Zustand                       | Léger, sans boilerplate Redux                     |
