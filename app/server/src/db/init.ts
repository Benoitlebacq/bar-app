import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const dataDir = path.join(__dirname, "..", "..", "..", "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, "bar.db");
export const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS produits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    categorie TEXT,
    prix_vente REAL NOT NULL,
    prix_achat REAL,
    stock INTEGER DEFAULT 0,
    actif INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS tables_bar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    numero TEXT NOT NULL,
    statut TEXT DEFAULT 'libre'
  );

  CREATE TABLE IF NOT EXISTS commandes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    table_id INTEGER REFERENCES tables_bar(id),
    ouverte_a DATETIME DEFAULT CURRENT_TIMESTAMP,
    fermee_a DATETIME,
    statut TEXT DEFAULT 'ouverte',
    total REAL DEFAULT 0,
    mode_paiement TEXT
  );

  CREATE TABLE IF NOT EXISTS lignes_commande (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    commande_id INTEGER REFERENCES commandes(id),
    produit_id INTEGER REFERENCES produits(id),
    quantite INTEGER NOT NULL,
    prix_unitaire REAL NOT NULL,
    note TEXT
  );

  CREATE TABLE IF NOT EXISTS mouvements_caisse (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    montant REAL NOT NULL,
    commande_id INTEGER,
    note TEXT,
    cree_a DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

console.log(`[db] SQLite prête : ${dbPath}`);
