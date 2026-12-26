import { execFileSync } from 'node:child_process'
const repo = 'eason20050822/honghuang-ascension-3d'
const url = 'https://github.com/' + repo + '.git'
const run = (program, ...args) =>
  execFileSync(program, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
const gh = (...args) => run('gh', ...args)
const api = (path, ...args) => gh('api', 'repos/' + repo + path, ...args)
function exists(path) {
  try {
    api(path)
    return true
  } catch (err) {
    if (err.stderr?.toString().includes('404')) return false
    throw err
  }
}
try {
  if (gh('api', 'user', '--jq', '.login') !== repo.split('/')[0]) throw new Error('请切换到目标 GitHub 账号')
  if (run('git', 'remote', 'get-url', 'origin') !== url) throw new Error('origin 与目标不一致')
  if (!exists(''))
    gh('repo', 'create', repo, '--public', '--description', '洪荒纪元 3D · 从微末至永恒超脱 | 程序化修仙小游戏')
  if (api('', '--jq', '.visibility') !== 'public') throw new Error('仓库不是公开仓库')
  if (!exists('/pages')) api('/pages', '-X', 'POST', '-f', 'build_type=workflow')
  else if (api('/pages', '--jq', '.build_type') !== 'workflow')
    api('/pages', '-X', 'PUT', '-f', 'build_type=workflow')
  console.log(run('git', 'push', '-u', 'origin', 'main'))
  console.log('https://eason20050822.github.io/honghuang-ascension-3d/')
} catch (e) {
  console.error(e.stderr?.toString() || e.message)
  process.exitCode = 1
}
