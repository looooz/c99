#!/bin/bash
cd "$(dirname "$0")"

echo "============================================"
echo "  个人作品集展示工具 - 一键启动"
echo "  前端端口: 3099 | 后端端口: 5099"
echo "============================================"

if [ ! -d "server/node_modules" ]; then
  echo "正在安装后端依赖..."
  cd server && npm install
  cd ..
fi

if [ ! -d "client/node_modules" ]; then
  echo "正在安装前端依赖..."
  cd client && npm install
  cd ..
fi

echo "启动服务中..."
node start.js
