# 个人作品集展示工具

基于 Node.js + Express + SQLite3 + Vue 3 的个人作品集展示系统。

## 功能特性

### 作品管理
- 添加 / 编辑 / 删除作品
- 作品字段：名称、封面图、简介、分类、GitHub链接、在线预览链接、创作日期、多张轮播图、多标签
- 按分类筛选（UI设计 / 插画 / 摄影 / 开发项目 / 写作）
- 按标签筛选
- 拖拽排序

### 作品展示
- 瀑布流网格展示
- 点击作品查看详情
- 详情页：作品介绍、图片轮播（自动播放）、标签、GitHub/预览链接

### 个人介绍
- 头像、姓名、简介
- 技能标签
- 社交链接

### 数据导出
- 一键导出所有作品和个人资料为 JSON

## 技术栈
- 后端：Node.js + Express + SQLite3 + multer
- 前端：Vue 3 + Vue Router + Vite

## 启动方式

### 方式一：一键启动（推荐）
```bash
chmod +x start.command   # 首次执行
./start.command
```

### 方式二：脚本启动
```bash
npm run install:all   # 首次安装依赖
npm start
```

### 方式三：分别启动
```bash
# 终端1：后端
cd server
npm install
npm start   # http://localhost:5099

# 终端2：前端
cd client
npm install
npm run dev   # http://localhost:3099
```

## 访问地址
- 前端展示页：http://localhost:3099
- 管理后台：http://localhost:3099/#/admin
- 后端 API：http://localhost:5099
