const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('./db');

const app = express();
const PORT = 5099;
const JWT_SECRET = process.env.JWT_SECRET || 'portfolio-secret-key-2024';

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

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: '未提供认证令牌' });
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (e) {
    res.status(401).json({ error: '认证令牌无效' });
  }
}

app.post('/api/auth/register', async (req, res) => {
  const { username, password, email } = req.body;
  if (!username || !password) return res.status(400).json({ error: '用户名和密码不能为空' });
  
  const hashedPassword = await bcrypt.hash(password, 10);
  
  db.run(
    'INSERT INTO users (username, password, email) VALUES (?, ?, ?)',
    [username, hashedPassword, email || ''],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) return res.status(400).json({ error: '用户名已存在' });
        return res.status(500).json({ error: err.message });
      }
      const token = jwt.sign({ id: this.lastID, username }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, user: { id: this.lastID, username, email, theme: 'light' } });
    }
  );
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: '用户名和密码不能为空' });
  
  db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(401).json({ error: '用户名或密码错误' });
    
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: '用户名或密码错误' });
    
    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, username: user.username, email: user.email, theme: user.theme } });
  });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  db.get('SELECT id, username, email, theme FROM users WHERE id = ?', [req.user.id], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(404).json({ error: '用户不存在' });
    res.json({ user });
  });
});

app.put('/api/auth/theme', authMiddleware, (req, res) => {
  const { theme } = req.body;
  if (!theme || !['light', 'dark'].includes(theme)) {
    return res.status(400).json({ error: '无效的主题' });
  }
  
  db.run('UPDATE users SET theme = ? WHERE id = ?', [theme, req.user.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, theme });
  });
});

const projectUpload = multer({ storage: multer.memoryStorage() });

function findFileRecursive(dir, filename) {
  const target = filename.toLowerCase();
  const items = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of items) {
    if (!item.isDirectory() && item.name.toLowerCase() === target) {
      return path.join(dir, item.name);
    }
  }
  for (const item of items) {
    if (item.isDirectory() && !['node_modules', '.git', 'dist', 'build'].includes(item.name)) {
      const result = findFileRecursive(path.join(dir, item.name), filename);
      if (result) return result;
    }
  }
  return null;
}

function findImagesRecursive(dir, baseDir) {
  let images = [];
  const items = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of items) {
    const fullPath = path.join(dir, item.name);
    if (item.isDirectory()) {
      if (!['node_modules', '.git'].includes(item.name)) {
        images = images.concat(findImagesRecursive(fullPath, baseDir));
      }
    } else if (/\.(jpg|jpeg|png|gif|webp|svg)$/i.test(item.name)) {
      images.push(path.relative(baseDir, fullPath).replace(/\\/g, '/'));
    }
  }
  return images;
}

function parseProjectDescription(dirPath) {
  const result = {
    name: '',
    description: '',
    tags: [],
    author: '',
    version: '',
    github_url: ''
  };
  
  const pkgPath = findFileRecursive(dirPath, 'package.json');
  if (pkgPath) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      result.name = pkg.name || result.name;
      result.description = pkg.description || result.description;
      result.version = pkg.version || result.version;
      result.author = typeof pkg.author === 'string' ? pkg.author : pkg.author?.name || result.author;
      result.github_url = pkg.repository?.url?.replace('git+', '').replace('.git', '') || pkg.homepage || result.github_url;
      
      if (pkg.keywords && Array.isArray(pkg.keywords)) {
        result.tags.push(...pkg.keywords.slice(0, 5));
      }
      if (pkg.scripts) {
        const scriptKeys = Object.keys(pkg.scripts);
        if (scriptKeys.includes('dev') || scriptKeys.includes('serve')) result.tags.push('开发项目');
        if (scriptKeys.includes('build')) result.tags.push('可构建');
      }
      if (pkg.dependencies) {
        const deps = Object.keys(pkg.dependencies);
        if (deps.includes('vue')) result.tags.push('Vue');
        if (deps.includes('react')) result.tags.push('React');
        if (deps.includes('express')) result.tags.push('Node.js');
        if (deps.includes('@angular/core')) result.tags.push('Angular');
      }
    } catch (e) {}
  }
  
  const readmeCandidates = ['README.md', 'readme.md', 'README.MD', 'Readme.md', 'README.rst', 'README.txt'];
  let readmePath = null;
  for (const name of readmeCandidates) {
    readmePath = findFileRecursive(dirPath, name);
    if (readmePath) break;
  }
  
  if (readmePath) {
    try {
      const content = fs.readFileSync(readmePath, 'utf-8');
      if (!result.description) {
        const firstPara = content.split(/\n\n/)[0]?.replace(/#+\s+/g, '').trim();
        if (firstPara && firstPara.length < 200) {
          result.description = firstPara;
        } else {
          result.description = content.replace(/#+\s+/g, '').substring(0, 200).trim() + '...';
        }
      }
      if (!result.name) {
        const titleMatch = content.match(/^#\s+(.+)$/m);
        if (titleMatch) result.name = titleMatch[1].trim();
      }
    } catch (e) {}
  }
  
  const uniqueTags = [...new Set(result.tags)];
  result.tags = uniqueTags.slice(0, 10);
  
  return result;
}

app.post('/api/works/parse-local', authMiddleware, projectUpload.any(), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: '未上传项目文件' });
    }
    
    const projectId = Date.now().toString();
    const projectDir = path.join(__dirname, 'uploads', 'projects', projectId);
    fs.mkdirSync(projectDir, { recursive: true });
    
    const IGNORE_DIRS_RE = /(^|[\\/])node_modules([\\/]|$)|(^|[\\/])\.git([\\/]|$)|(^|[\\/])dist([\\/]|$)|(^|[\\/])build([\\/]|$)|(^|[\\/])\.next([\\/]|$)/i;
    
    req.files.forEach(file => {
      const relativePath = (file.originalname || file.name || 'file').replace(/\\/g, '/');
      if (IGNORE_DIRS_RE.test(relativePath)) return;
      if (!file.buffer || file.buffer.length === 0) return;
      const fullPath = path.join(projectDir, relativePath);
      const dir = path.dirname(fullPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      try {
        fs.writeFileSync(fullPath, file.buffer);
      } catch (writeErr) {
        console.error('写文件失败:', fullPath, writeErr.message);
      }
    });
    
    const parsed = parseProjectDescription(projectDir);
    parsed.local_path = `/uploads/projects/${projectId}`;
    
    const imageFiles = findImagesRecursive(projectDir, projectDir);
    if (imageFiles.length) {
      const coverImg = imageFiles.find(f => /^(cover|logo|icon|screenshot)/i.test(path.basename(f))) || imageFiles[0];
      parsed.cover = `${parsed.local_path}/${coverImg}`;
      parsed.images = imageFiles.slice(0, 10).map(f => ({ url: `${parsed.local_path}/${f}` }));
    }
    
    res.json(parsed);
  } catch (e) {
    console.error('解析项目出错:', e);
    res.status(500).json({ error: '解析项目失败: ' + (e.message || String(e)) });
  }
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
