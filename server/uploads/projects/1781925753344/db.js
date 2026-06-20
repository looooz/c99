const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'portfolio.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS works (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    cover TEXT,
    description TEXT,
    category TEXT,
    github_url TEXT,
    preview_url TEXT,
    create_date TEXT,
    sort_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS work_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    work_id INTEGER NOT NULL,
    image_url TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0,
    FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE CASCADE
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS work_tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    work_id INTEGER NOT NULL,
    tag TEXT NOT NULL,
    FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE CASCADE
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT,
    avatar TEXT,
    bio TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS social_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    email TEXT,
    theme TEXT DEFAULT 'light',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS user_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    setting_key TEXT NOT NULL,
    setting_value TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id, setting_key)
  )`);

  db.get("SELECT COUNT(*) as count FROM profile", (err, row) => {
    if (row.count === 0) {
      db.run("INSERT INTO profile (id, name, avatar, bio) VALUES (1, ?, ?, ?)", 
        ["张三", "", "一个热爱创作的设计师与开发者"]);
    }
  });

  db.get("SELECT COUNT(*) as count FROM skills", (err, row) => {
    if (row.count === 0) {
      const stmt = db.prepare("INSERT INTO skills (name, sort_order) VALUES (?, ?)");
      stmt.run("UI设计", 1);
      stmt.run("Vue.js", 2);
      stmt.run("Node.js", 3);
      stmt.run("插画", 4);
      stmt.finalize();
    }
  });

  db.get("SELECT COUNT(*) as count FROM social_links", (err, row) => {
    if (row.count === 0) {
      const stmt = db.prepare("INSERT INTO social_links (name, url, sort_order) VALUES (?, ?, ?)");
      stmt.run("GitHub", "https://github.com", 1);
      stmt.run("微博", "https://weibo.com", 2);
      stmt.finalize();
    }
  });
});

module.exports = db;
