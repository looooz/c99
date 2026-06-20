const { spawn } = require('child_process')
const path = require('path')

const serverDir = path.join(__dirname, 'server')
const clientDir = path.join(__dirname, 'client')

const server = spawn('npm', ['start'], {
  cwd: serverDir,
  stdio: 'inherit',
  shell: true
})

const client = spawn('npm', ['run', 'dev'], {
  cwd: clientDir,
  stdio: 'inherit',
  shell: true
})

server.on('close', code => {
  console.log(`后端服务退出，退出码: ${code}`)
  client.kill()
})

client.on('close', code => {
  console.log(`前端服务退出，退出码: ${code}`)
  server.kill()
})

process.on('SIGINT', () => {
  server.kill()
  client.kill()
  process.exit(0)
})
