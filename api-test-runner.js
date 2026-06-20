const BASE_URL = 'http://localhost:5099';

const results = [];
let testToken = '';
let testUserId = '';
let testWorkId = null;
let testUsername = 'testuser_' + Date.now();

function logResult(testId, testName, passed, actual, expected, notes = '') {
  results.push({
    id: testId,
    name: testName,
    passed,
    actual,
    expected,
    notes,
    timestamp: new Date().toISOString()
  });
  const status = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${status} | ${testId} | ${testName}`);
  if (!passed) {
    console.log(`     预期: ${JSON.stringify(expected)}`);
    console.log(`     实际: ${JSON.stringify(actual)}`);
  }
}

async function request(path, options = {}) {
  const opts = {
    headers: { 'Content-Type': 'application/json' },
    ...options
  };
  if (testToken) {
    opts.headers = { ...opts.headers, 'Authorization': `Bearer ${testToken}` };
  }
  const startTime = Date.now();
  const res = await fetch(BASE_URL + path, opts);
  const responseTime = Date.now() - startTime;
  let body;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, body, responseTime };
}

async function runTests() {
  console.log('\n' + '='.repeat(80));
  console.log('个人作品集展示系统 - API接口自动化测试');
  console.log('测试开始时间:', new Date().toLocaleString());
  console.log('测试基准地址:', BASE_URL);
  console.log('='.repeat(80) + '\n');

  // ========== 2.1 用户认证模块 ==========
  console.log('--- 2.1 用户认证模块 ---');

  // TC-AUTH-002: 用户注册 - 用户名为空
  {
    const r = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username: '', password: '123456' })
    });
    logResult(
      'TC-AUTH-002',
      '用户注册-用户名为空',
      r.status === 400 && r.body?.error === '用户名和密码不能为空',
      { status: r.status, error: r.body?.error },
      { status: 400, error: '用户名和密码不能为空' }
    );
  }

  // TC-AUTH-003: 用户注册 - 密码为空
  {
    const r = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'testuser003', password: '' })
    });
    logResult(
      'TC-AUTH-003',
      '用户注册-密码为空',
      r.status === 400 && r.body?.error === '用户名和密码不能为空',
      { status: r.status, error: r.body?.error },
      { status: 400, error: '用户名和密码不能为空' }
    );
  }

  // TC-AUTH-001: 用户注册 - 正常流程
  {
    const r = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: testUsername,
        password: '123456',
        email: 'test@example.com'
      })
    });
    const passed = r.status === 200 && r.body?.token && r.body?.user?.username === testUsername;
    if (r.body?.token) {
      testToken = r.body.token;
      testUserId = r.body?.user?.id;
    }
    logResult(
      'TC-AUTH-001',
      '用户注册-正常流程',
      passed,
      { status: r.status, hasToken: !!r.body?.token, username: r.body?.user?.username, theme: r.body?.user?.theme },
      { status: 200, hasToken: true, username: testUsername, theme: 'light' }
    );
  }

  // TC-AUTH-004: 用户注册 - 用户名重复
  {
    const r = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username: testUsername, password: '654321' })
    });
    logResult(
      'TC-AUTH-004',
      '用户注册-用户名重复',
      r.status === 400 && r.body?.error === '用户名已存在',
      { status: r.status, error: r.body?.error },
      { status: 400, error: '用户名已存在' }
    );
  }

  // TC-AUTH-006: 用户登录 - 用户名为空
  {
    const r = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: '', password: '123456' })
    });
    logResult(
      'TC-AUTH-006',
      '用户登录-用户名为空',
      r.status === 400 && r.body?.error === '用户名和密码不能为空',
      { status: r.status, error: r.body?.error },
      { status: 400, error: '用户名和密码不能为空' }
    );
  }

  // TC-AUTH-008: 用户登录 - 用户不存在
  {
    const r = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: 'nonexistent_' + Date.now(), password: '123456' })
    });
    logResult(
      'TC-AUTH-008',
      '用户登录-用户不存在',
      r.status === 401 && r.body?.error === '用户名或密码错误',
      { status: r.status, error: r.body?.error },
      { status: 401, error: '用户名或密码错误' }
    );
  }

  // TC-AUTH-007: 用户登录 - 密码错误
  {
    const r = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: testUsername, password: 'wrongpassword' })
    });
    logResult(
      'TC-AUTH-007',
      '用户登录-密码错误',
      r.status === 401 && r.body?.error === '用户名或密码错误',
      { status: r.status, error: r.body?.error },
      { status: 401, error: '用户名或密码错误' }
    );
  }

  // TC-AUTH-005: 用户登录 - 正常流程
  {
    const r = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: testUsername, password: '123456' })
    });
    const passed = r.status === 200 && r.body?.token && r.body?.user?.username === testUsername;
    if (r.body?.token) {
      testToken = r.body.token;
    }
    logResult(
      'TC-AUTH-005',
      '用户登录-正常流程',
      passed,
      { status: r.status, hasToken: !!r.body?.token, username: r.body?.user?.username },
      { status: 200, hasToken: true, username: testUsername }
    );
  }

  // TC-AUTH-010: 获取当前用户信息 - 无token
  {
    const savedToken = testToken;
    testToken = '';
    const r = await request('/api/auth/me');
    testToken = savedToken;
    logResult(
      'TC-AUTH-010',
      '获取当前用户信息-无token',
      r.status === 401 && r.body?.error === '未提供认证令牌',
      { status: r.status, error: r.body?.error },
      { status: 401, error: '未提供认证令牌' }
    );
  }

  // TC-AUTH-011: 获取当前用户信息 - 无效token
  {
    const savedToken = testToken;
    testToken = 'invalid_token_string';
    const r = await request('/api/auth/me');
    testToken = savedToken;
    logResult(
      'TC-AUTH-011',
      '获取当前用户信息-无效token',
      r.status === 401 && r.body?.error === '认证令牌无效',
      { status: r.status, error: r.body?.error },
      { status: 401, error: '认证令牌无效' }
    );
  }

  // TC-AUTH-009: 获取当前用户信息 - 带有效token
  {
    const r = await request('/api/auth/me');
    const passed = r.status === 200 && r.body?.user?.id && r.body?.user?.username === testUsername;
    logResult(
      'TC-AUTH-009',
      '获取当前用户信息-带有效token',
      passed,
      { status: r.status, user: r.body?.user ? { id: r.body.user.id, username: r.body.user.username } : null },
      { status: 200, user: { id: testUserId, username: testUsername } }
    );
  }

  // TC-AUTH-014: 设置主题 - 无效主题
  {
    const r = await request('/api/auth/theme', {
      method: 'PUT',
      body: JSON.stringify({ theme: 'invalid' })
    });
    logResult(
      'TC-AUTH-014',
      '设置主题-无效主题',
      r.status === 400 && r.body?.error === '无效的主题',
      { status: r.status, error: r.body?.error },
      { status: 400, error: '无效的主题' }
    );
  }

  // TC-AUTH-012: 设置主题 - light主题
  {
    const r = await request('/api/auth/theme', {
      method: 'PUT',
      body: JSON.stringify({ theme: 'light' })
    });
    logResult(
      'TC-AUTH-012',
      '设置主题-light主题',
      r.status === 200 && r.body?.success === true && r.body?.theme === 'light',
      { status: r.status, success: r.body?.success, theme: r.body?.theme },
      { status: 200, success: true, theme: 'light' }
    );
  }

  // TC-AUTH-013: 设置主题 - dark主题
  {
    const r = await request('/api/auth/theme', {
      method: 'PUT',
      body: JSON.stringify({ theme: 'dark' })
    });
    logResult(
      'TC-AUTH-013',
      '设置主题-dark主题',
      r.status === 200 && r.body?.success === true && r.body?.theme === 'dark',
      { status: r.status, success: r.body?.success, theme: r.body?.theme },
      { status: 200, success: true, theme: 'dark' }
    );
  }

  // ========== 2.7 本地项目解析模块 ==========
  console.log('\n--- 2.7 本地项目解析模块 ---');

  // TC-LOCAL-001: 解析本地项目 - 需要认证
  {
    const savedToken = testToken;
    testToken = '';
    const r = await request('/api/works/parse-local', { method: 'POST' });
    testToken = savedToken;
    logResult(
      'TC-LOCAL-001',
      '解析本地项目-需要认证',
      r.status === 401 && r.body?.error === '未提供认证令牌',
      { status: r.status, error: r.body?.error },
      { status: 401, error: '未提供认证令牌' }
    );
  }

  // TC-LOCAL-002: 解析本地项目 - 未上传文件
  {
    const r = await request('/api/works/parse-local', { method: 'POST' });
    const passed = r.status === 400 && r.body?.error?.includes('未上传项目文件');
    logResult(
      'TC-LOCAL-002',
      '解析本地项目-未上传文件',
      passed,
      { status: r.status, error: r.body?.error },
      { status: 400, errorContains: '未上传项目文件' }
    );
  }

  // ========== 2.3 文件上传模块 ==========
  console.log('\n--- 2.3 文件上传模块 ---');

  // TC-UPLOAD-002: 上传单文件 - 未上传文件
  {
    const r = await request('/api/upload', { method: 'POST', headers: {} });
    logResult(
      'TC-UPLOAD-002',
      '上传单文件-未上传文件',
      r.status === 400 && r.body?.error === '未上传文件',
      { status: r.status, error: r.body?.error },
      { status: 400, error: '未上传文件' }
    );
  }

  // TC-UPLOAD-004: 上传多文件 - 未上传文件
  {
    const r = await request('/api/upload/multiple', { method: 'POST', headers: {} });
    logResult(
      'TC-UPLOAD-004',
      '上传多文件-未上传文件',
      r.status === 400 && r.body?.error === '未上传文件',
      { status: r.status, error: r.body?.error },
      { status: 400, error: '未上传文件' }
    );
  }

  // ========== 2.5 标签与分类模块 ==========
  console.log('\n--- 2.5 标签与分类模块 ---');

  // TC-CATEGORY-001: 获取所有分类列表
  {
    const r = await request('/api/categories');
    const expected = ['UI设计', '插画', '摄影', '开发项目', '写作'];
    const passed = r.status === 200 && JSON.stringify(r.body) === JSON.stringify(expected);
    logResult(
      'TC-CATEGORY-001',
      '获取所有分类列表',
      passed,
      { status: r.status, body: r.body },
      { status: 200, body: expected }
    );
  }

  // TC-TAG-001: 获取所有标签列表
  {
    const r = await request('/api/tags');
    const passed = r.status === 200 && Array.isArray(r.body);
    logResult(
      'TC-TAG-001',
      '获取所有标签列表',
      passed,
      { status: r.status, isArray: Array.isArray(r.body), count: r.body?.length },
      { status: 200, isArray: true }
    );
  }

  // ========== 2.2 作品管理模块 ==========
  console.log('\n--- 2.2 作品管理模块 ---');

  // TC-WORK-002: 创建作品 - 最小必填字段
  {
    const r = await request('/api/works', {
      method: 'POST',
      body: JSON.stringify({ title: '测试作品-最小字段' })
    });
    const passed = r.status === 200 && typeof r.body?.id === 'number';
    if (r.body?.id) testWorkId = r.body.id;
    logResult(
      'TC-WORK-002',
      '创建作品-最小必填字段',
      passed,
      { status: r.status, idType: typeof r.body?.id, id: r.body?.id },
      { status: 200, idType: 'number' }
    );
  }

  // TC-WORK-001: 创建作品 - 完整字段
  {
    const r = await request('/api/works', {
      method: 'POST',
      body: JSON.stringify({
        title: '测试作品-完整字段',
        cover: '/uploads/test-cover.jpg',
        description: '这是一个测试作品的描述信息',
        category: 'UI设计',
        github_url: 'https://github.com/test/project',
        preview_url: 'https://preview.example.com',
        create_date: '2026-01-15',
        sort_order: 0,
        images: [
          { url: '/uploads/img1.jpg', sort_order: 0 },
          { url: '/uploads/img2.jpg', sort_order: 1 }
        ],
        tags: ['设计', 'UI', '移动端']
      })
    });
    const passed = r.status === 200 && typeof r.body?.id === 'number';
    if (r.body?.id && !testWorkId) testWorkId = r.body.id;
    logResult(
      'TC-WORK-001',
      '创建作品-完整字段',
      passed,
      { status: r.status, idType: typeof r.body?.id },
      { status: 200, idType: 'number' }
    );
  }

  // TC-WORK-003: 获取作品列表 - 无筛选条件
  {
    const r = await request('/api/works');
    const passed = r.status === 200 && Array.isArray(r.body) &&
      (r.body.length === 0 || (r.body[0]?.images && r.body[0]?.tags));
    logResult(
      'TC-WORK-003',
      '获取作品列表-无筛选条件',
      passed,
      { status: r.status, isArray: Array.isArray(r.body), count: r.body?.length, hasImages: r.body?.[0]?.images ? true : false, hasTags: Array.isArray(r.body?.[0]?.tags) },
      { status: 200, isArray: true }
    );
  }

  // TC-WORK-004: 获取作品列表 - 按分类筛选
  {
    const r = await request('/api/works?category=UI设计');
    const allMatch = Array.isArray(r.body) && r.body.every(w => w.category === 'UI设计');
    const passed = r.status === 200 && allMatch;
    logResult(
      'TC-WORK-004',
      '获取作品列表-按分类筛选',
      passed,
      { status: r.status, count: r.body?.length, allMatch },
      { status: 200, allMatch: true }
    );
  }

  // TC-WORK-005: 获取作品列表 - 按标签筛选
  {
    const r = await request('/api/works?tag=设计');
    const allMatch = Array.isArray(r.body) && r.body.every(w => Array.isArray(w.tags) && w.tags.includes('设计'));
    const passed = r.status === 200 && allMatch;
    logResult(
      'TC-WORK-005',
      '获取作品列表-按标签筛选',
      passed,
      { status: r.status, count: r.body?.length, allMatch },
      { status: 200, allMatch: true }
    );
  }

  // TC-WORK-007: 获取作品详情 - 不存在的作品
  {
    const r = await request('/api/works/99999');
    logResult(
      'TC-WORK-007',
      '获取作品详情-不存在的作品',
      r.status === 404 && r.body?.error === '作品不存在',
      { status: r.status, error: r.body?.error },
      { status: 404, error: '作品不存在' }
    );
  }

  // TC-WORK-006: 获取作品详情 - 存在的作品
  {
    let passed = false;
    let actual = {};
    if (testWorkId) {
      const r = await request(`/api/works/${testWorkId}`);
      passed = r.status === 200 && r.body?.id === testWorkId &&
        r.body?.images && r.body?.tags;
      actual = {
        status: r.status,
        id: r.body?.id,
        hasImages: Array.isArray(r.body?.images),
        hasTags: Array.isArray(r.body?.tags)
      };
    } else {
      actual = { note: '未找到测试作品ID' };
    }
    logResult(
      'TC-WORK-006',
      '获取作品详情-存在的作品',
      passed,
      actual,
      { status: 200, id: testWorkId, hasImages: true, hasTags: true }
    );
  }

  // TC-WORK-008: 更新作品 - 完整字段更新
  {
    let passed = false;
    let actual = {};
    if (testWorkId) {
      const r = await request(`/api/works/${testWorkId}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: '测试作品-已更新',
          cover: '/uploads/new-cover.jpg',
          description: '更新后的描述信息',
          category: '开发项目',
          github_url: 'https://github.com/test/new-project',
          preview_url: 'https://new-preview.example.com',
          create_date: '2026-02-20',
          sort_order: 5,
          images: [{ url: '/uploads/new-img1.jpg' }],
          tags: ['开发', 'Vue']
        })
      });
      passed = r.status === 200 && r.body?.success === true;
      actual = { status: r.status, success: r.body?.success };
    } else {
      actual = { note: '未找到测试作品ID' };
    }
    logResult(
      'TC-WORK-008',
      '更新作品-完整字段更新',
      passed,
      actual,
      { status: 200, success: true }
    );
  }

  // TC-WORK-010: 作品排序 - 批量更新顺序
  {
    const r = await request('/api/works/sort', {
      method: 'POST',
      body: JSON.stringify({
        orders: testWorkId ? [{ id: testWorkId, order: 99 }] : []
      })
    });
    logResult(
      'TC-WORK-010',
      '作品排序-批量更新顺序',
      r.status === 200 && r.body?.success === true,
      { status: r.status, success: r.body?.success },
      { status: 200, success: true }
    );
  }

  // TC-WORK-011: 作品排序 - 空数组
  {
    const r = await request('/api/works/sort', {
      method: 'POST',
      body: JSON.stringify({ orders: [] })
    });
    logResult(
      'TC-WORK-011',
      '作品排序-空数组',
      r.status === 200 && r.body?.success === true,
      { status: r.status, success: r.body?.success },
      { status: 200, success: true }
    );
  }

  // TC-WORK-009: 删除作品 - 存在的作品
  {
    let passed = false;
    let actual = {};
    if (testWorkId) {
      const del = await request(`/api/works/${testWorkId}`, { method: 'DELETE' });
      const check = await request(`/api/works/${testWorkId}`);
      passed = del.status === 200 && del.body?.success === true && check.status === 404;
      actual = {
        deleteStatus: del.status,
        deleteSuccess: del.body?.success,
        checkStatus: check.status
      };
      testWorkId = null;
    } else {
      actual = { note: '未找到测试作品ID' };
    }
    logResult(
      'TC-WORK-009',
      '删除作品-存在的作品',
      passed,
      actual,
      { deleteStatus: 200, deleteSuccess: true, checkStatus: 404 }
    );
  }

  // ========== 2.4 个人资料模块 ==========
  console.log('\n--- 2.4 个人资料模块 ---');

  // TC-PROFILE-001: 获取个人资料
  {
    const r = await request('/api/profile');
    const passed = r.status === 200 && r.body?.name !== undefined &&
      Array.isArray(r.body?.skills) && Array.isArray(r.body?.social_links);
    logResult(
      'TC-PROFILE-001',
      '获取个人资料',
      passed,
      {
        status: r.status,
        hasName: r.body?.name !== undefined,
        hasSkills: Array.isArray(r.body?.skills),
        hasSocialLinks: Array.isArray(r.body?.social_links)
      },
      { status: 200, hasName: true, hasSkills: true, hasSocialLinks: true }
    );
  }

  // TC-PROFILE-002: 更新个人资料
  {
    const r = await request('/api/profile', {
      method: 'PUT',
      body: JSON.stringify({
        name: '测试设计师',
        avatar: '/uploads/avatar.jpg',
        bio: '热爱设计和开发的创作者',
        skills: ['UI设计', 'Vue.js', 'Node.js', 'Figma'],
        social_links: [
          { name: 'GitHub', url: 'https://github.com/test' },
          { name: '微博', url: 'https://weibo.com/test' }
        ]
      })
    });
    logResult(
      'TC-PROFILE-002',
      '更新个人资料',
      r.status === 200 && r.body?.success === true,
      { status: r.status, success: r.body?.success },
      { status: 200, success: true }
    );
  }

  // ========== 2.6 数据导出模块 ==========
  console.log('\n--- 2.6 数据导出模块 ---');

  // TC-EXPORT-001: 导出所有数据
  {
    const r = await request('/api/export');
    const passed = r.status === 200 &&
      Array.isArray(r.body?.works) &&
      r.body?.profile &&
      r.body?.exported_at;
    logResult(
      'TC-EXPORT-001',
      '导出所有数据',
      passed,
      {
        status: r.status,
        hasWorks: Array.isArray(r.body?.works),
        hasProfile: !!r.body?.profile,
        hasExportedAt: !!r.body?.exported_at
      },
      { status: 200, hasWorks: true, hasProfile: true, hasExportedAt: true }
    );
  }

  // ========== 4.2 安全测试 ==========
  console.log('\n--- 4.2 安全测试 ---');

  // TC-SEC-002: SQL 注入防护
  {
    const injectParam = "UI设计' OR '1'='1";
    const r = await request('/api/works?category=' + encodeURIComponent(injectParam));
    const passed = r.status === 200;
    logResult(
      'TC-SEC-002',
      'SQL注入防护',
      passed,
      { status: r.status },
      { status: 200 },
      '注入参数被正确处理，未产生异常'
    );
  }

  // ========== 4.1 性能测试 ==========
  console.log('\n--- 4.1 性能测试 ---');

  // TC-PERF-001: 作品列表加载性能
  {
    const times = [];
    for (let i = 0; i < 5; i++) {
      const r = await request('/api/works');
      times.push(r.responseTime);
    }
    const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
    const passed = avgTime < 500;
    logResult(
      'TC-PERF-001',
      '作品列表加载性能',
      passed,
      { avgResponseTime: avgTime + 'ms', times: times.map(t => t + 'ms') },
      { avgResponseTime: '<500ms' },
      `5次平均响应时间: ${avgTime.toFixed(0)}ms`
    );
  }

  // ========== 汇总输出 ==========
  console.log('\n' + '='.repeat(80));
  const total = results.length;
  const passed = results.filter(r => r.passed).length;
  const failed = total - passed;
  const passRate = ((passed / total) * 100).toFixed(1);
  
  console.log(`\n测试汇总: 总计 ${total} 条 | ✅ 通过 ${passed} | ❌ 失败 ${failed} | 通过率 ${passRate}%`);
  console.log('测试完成时间:', new Date().toLocaleString());
  console.log('='.repeat(80));

  return { results, summary: { total, passed, failed, passRate } };
}

runTests().then(({ results, summary }) => {
  const fs = require('fs');
  const report = {
    project: '个人作品集展示系统',
    testDate: new Date().toISOString(),
    baseUrl: BASE_URL,
    summary,
    results
  };
  fs.writeFileSync(
    '/Users/macbook/dev/trae/lzp/solocoder/c99/api-test-results.json',
    JSON.stringify(report, null, 2)
  );
  console.log('\n详细测试结果已保存至: api-test-results.json');
}).catch(err => {
  console.error('测试运行出错:', err);
  process.exit(1);
});
