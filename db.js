// db.js - very lightweight JSON-file "database" wrapper.
// Good enough for a mini demo app; swap for real DB (MongoDB/Postgres) in production.
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'db.json');

function readDB() {
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function getNextId(db, collection) {
  const id = db.nextId[collection];
  db.nextId[collection] += 1;
  return id;
}

module.exports = { readDB, writeDB, getNextId };
