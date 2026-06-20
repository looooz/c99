const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('./db');

const app = express();
const PORT = 5099;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: '未上传文件' });
  }
  res.json({ url: `/uploads/${req.file.filename}` });
});

app.post('/api/upload/multiple', upload.array('files', 20), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: '未上传文件' });
  }
  const urls = req.files.map(f => `/uploads/${f.filename}`);
  res.json({ urls });
});

app.get('/api/works', (req, res) => {
  const { category, tag } = req.query;
  let sql = `SELECT DISTINCT w.* FROM works w`;
  const params = [];

  if (tag) {
    sql += ` LEFT JOIN work_tags wt ON w.id = wt.work_id`;
  }

  const conditions = [];
  if (category) {
    conditions.push('w.category = ?');
    params.push(category);
  }
  if (tag) {
    conditions.push('wt.tag = ?');
    params.push(tag);
  }
  if (conditions.length) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }
  sql += ' ORDER BY w.sort_order ASC, w.id DESC';

  db.all(sql, params, (err, works) => {
    if (err) return res.status(500).json({ error: err.message });

    const workIds = works.map(w => w.id);
    if (workIds.length === 0) return res.json([]);

    const placeholders = workIds.map(() => '?').join(',');
    
    db.all(`SELECT * FROM work_images WHERE work_id IN (${placeholders}) ORDER BY sort_order ASC`, workIds, (err, images) => {
      if (err) return res.status(500).json({ error: err.message });

      db.all(`SELECT * FROM work_tags WHERE work_id IN (${placeholders})`, workIds, (err, tags) => {
        if (err) return res.status(500).json({ error: err.message });

        const imageMap = {};
        images.forEach(img => {
          if (!imageMap[img.work_id]) imageMap[img.work_id] = [];
          imageMap[img.work_id].push(img);
        });

        const tagMap = {};
        tags.forEach(t => {
          if (!tagMap[t.work_id]) tagMap[t.work_id] = [];
          tagMap[t.work_id].push(t.tag);
        });

        works.forEach(w => {
          w.images = imageMap[w.id] || [];
          w.tags = tagMap[w.id] || [];
        });

        res.json(works);
      });
    });
  });
});

app.get('/api/works/:id', (req, res) => {
  db.get('SELECT * FROM works WHERE id = ?', [req.params.id], (err, work) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!work) return res.status(404).json({ error: '作品不存在' });

    db.all('SELECT * FROM work_images WHERE work_id = ? ORDER BY sort_order ASC', [work.id], (err, images) => {
      if (err) return res.status(500).json({ error: err.message });

      db.all('SELECT tag FROM work_tags WHERE work_id = ?', [work.id], (err, tags) => {
        if (err) return res.status(500).json({ error: err.message });
        work.images = images;
        work.tags = tags.map(t => t.tag);
        res.json(work);
      });
    });
  });
});

app.post('/api/works', (req, res) => {
  const { title, cover, description, category, github_url, preview_url, create_date, sort_order, images, tags } = req.body;
  
  db.run(
    `INSERT INTO works (title, cover, description, category, github_url, preview_url, create_date, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [title, cover || '', description || '', category || '', github_url || '', preview_url || '', create_date || '', sort_order || 0],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      const workId = this.lastID;

      if (images && images.length) {
        const imgStmt = db.prepare('INSERT INTO work_images (work_id, image_url, sort_order) VALUES (?, ?, ?)');
        images.forEach((img, idx) => {
          imgStmt.run(workId, img.url || img, img.sort_order || idx);
        });
        imgStmt.finalize();
      }

      if (tags && tags.length) {
        const tagStmt = db.prepare('INSERT INTO work_tags (work_id, tag) VALUES (?, ?)');
        tags.forEach(tag => {
          tagStmt.run(workId, tag);
        });
        tagStmt.finalize();
      }

      res.json({ id: workId });
    }
  );
});

app.put('/api/works/:id', (req, res) => {
  const { title, cover, description, category, github_url, preview_url, create_date, sort_order, images, tags } = req.body;
  const workId = req.params.id;

  db.run(
    `UPDATE works SET title=?, cover=?, description=?, category=?, github_url=?, preview_url=?, create_date=?, sort_order=?
     WHERE id=?`,
    [title, cover || '', description || '', category || '', github_url || '', preview_url || '', create_date || '', sort_order || 0, workId],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });

      db.run('DELETE FROM work_images WHERE work_id = ?', [workId], () => {
        db.run('DELETE FROM work_tags WHERE work_id = ?', [workId], () => {
          if (images && images.length) {
            const imgStmt = db.prepare('INSERT INTO work_images (work_id, image_url, sort_order) VALUES (?, ?, ?)');
            images.forEach((img, idx) => {
              imgStmt.run(workId, img.url || img, img.sort_order || idx);
            });
            imgStmt.finalize();
          }

          if (tags && tags.length) {
            const tagStmt = db.prepare('INSERT INTO work_tags (work_id, tag) VALUES (?, ?)');
            tags.forEach(tag => {
              tagStmt.run(workId, tag);
            });
            tagStmt.finalize();
          }

          res.json({ success: true });
        });
      });
    }
  );
});

app.delete('/api/works/:id', (req, res) => {
  const workId = req.params.id;
  db.all('SELECT image_url FROM work_images WHERE work_id = ?', [workId], (err, images) => {
    images.forEach(img => {
      const filePath = path.join(__dirname, img.image_url);
      if (fs.existsSync(filePath) && !img.image_url.startsWith('http')) {
        try { fs.unlinkSync(filePath); } catch(e) {}
      }
    });

    db.run('DELETE FROM works WHERE id = ?', [workId], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    });
  });
});

app.post('/api/works/sort', (req, res) => {
  const { orders } = req.body;
  if (!orders || !orders.length) return res.json({ success: true });

  const stmt = db.prepare('UPDATE works SET sort_order = ? WHERE id = ?');
  db.serialize(() => {
    orders.forEach(o => stmt.run(o.order, o.id));
    stmt.finalize();
  });
  res.json({ success: true });
});

app.get('/api/tags', (req, res) => {
  db.all('SELECT DISTINCT tag FROM work_tags ORDER BY tag', (err, tags) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(tags.map(t => t.tag));
  });
});

app.get('/api/categories', (req, res) => {
  const categories = ['UI设计', '插画', '摄影', '开发项目', '写作'];
  res.json(categories);
});

app.get('/api/profile', (req, res) => {
  db.get('SELECT * FROM profile WHERE id = 1', (err, profile) => {
    if (err) return res.status(500).json({ error: err.message });

    db.all('SELECT * FROM skills ORDER BY sort_order ASC, id ASC', (err, skills) => {
      if (err) return res.status(500).json({ error: err.message });

      db.all('SELECT * FROM social_links ORDER BY sort_order ASC, id ASC', (err, socials) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ ...profile, skills, social_links: socials });
      });
    });
  });
});

app.put('/api/profile', (req, res) => {
  const { name, avatar, bio, skills, social_links } = req.body;

  db.run(
    'UPDATE profile SET name=?, avatar=?, bio=? WHERE id=1',
    [name || '', avatar || '', bio || ''],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });

      db.run('DELETE FROM skills', () => {
        if (skills && skills.length) {
          const stmt = db.prepare('INSERT INTO skills (name, sort_order) VALUES (?, ?)');
          skills.forEach((s, idx) => stmt.run(typeof s === 'string' ? s : s.name, idx));
          stmt.finalize();
        }

        db.run('DELETE FROM social_links', () => {
          if (social_links && social_links.length) {
            const stmt = db.prepare('INSERT INTO social_links (name, url, sort_order) VALUES (?, ?, ?)');
            social_links.forEach((s, idx) => stmt.run(s.name, s.url, idx));
            stmt.finalize();
          }
          res.json({ success: true });
        });
      });
    }
  );
});

app.get('/api/export', (req, res) => {
  db.all('SELECT * FROM works ORDER BY sort_order ASC', (err, works) => {
    if (err) return res.status(500).json({ error: err.message });

    const workIds = works.map(w => w.id);
    if (workIds.length === 0) {
      return res.json({ works: [], profile: null, exported_at: new Date().toISOString() });
    }

    const placeholders = workIds.map(() => '?').join(',');

    db.all(`SELECT * FROM work_images WHERE work_id IN (${placeholders})`, workIds, (err, images) => {
      db.all(`SELECT * FROM work_tags WHERE work_id IN (${placeholders})`, workIds, (err, tags) => {
        db.get('SELECT * FROM profile WHERE id = 1', (err, profile) => {
          db.all('SELECT * FROM skills ORDER BY sort_order ASC', (err, skills) => {
            db.all('SELECT * FROM social_links ORDER BY sort_order ASC', (err, socials) => {
              const imageMap = {};
              images.forEach(img => {
                if (!imageMap[img.work_id]) imageMap[img.work_id] = [];
                imageMap[img.work_id].push(img);
              });

              const tagMap = {};
              tags.forEach(t => {
                if (!tagMap[t.work_id]) tagMap[t.work_id] = [];
                tagMap[t.work_id].push(t.tag);
              });

              works.forEach(w => {
                w.images = imageMap[w.id] || [];
                w.tags = tagMap[w.id] || [];
              });

              res.json({
                works,
                profile: { ...profile, skills, social_links: socials },
                exported_at: new Date().toISOString()
              });
            });
          });
        });
      });
    });
  });
});

app.listen(PORT, () => {
  console.log(`Portfolio backend running on http://localhost:${PORT}`);
});
