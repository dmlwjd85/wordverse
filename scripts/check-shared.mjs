#!/usr/bin/env node
// 비춤 픽쳐북과 비춤 어휘가 똑같이 들고 있어야 하는 파일이 서로 어긋났는지 확인한다.
// 두 저장소가 같은 코드를 복사해서 쓰기 때문에, 한쪽만 고치면 다른 쪽 화면은 예전 규칙으로 움직인다.
// (예: 쿠폰 이용 기간 계산이 한쪽만 바뀌면 두 서비스가 같은 쿠폰을 다르게 보여 준다.)
//
// 실행: node scripts/check-shared.mjs <다른 저장소 폴더>
//       node scripts/check-shared.mjs ../wordverse --warn   (어긋나도 실패로 끝내지 않고 알리기만)
// 이 파일도 두 저장소에 똑같이 둔다.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

// 왼쪽은 비춤 픽쳐북(picbook), 오른쪽은 비춤 어휘(wordverse)에서의 위치.
const shared = [
  ['src/lib/cutover.ts', 'src/lib/cutover.ts'],
  ['src/entry.ts', 'src/entry.ts'],
  ['src/school', 'src/school'],
  ['src/lib/couponClock.ts', 'src/couponClock.ts'],
  ['src/lib/coinLog.ts', 'src/coinLog.ts'],
  ['src/lib/appUpdates.ts', 'src/appUpdates.ts'],
  ['scripts/check-shared.mjs', 'scripts/check-shared.mjs'],
]
const names = ['picbook', 'wordverse']

function repoName(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).name
  } catch {
    return ''
  }
}
function files(root, at = '') {
  const here = join(root, at)
  if (!existsSync(here)) return []
  if (statSync(here).isFile()) return [at]
  return readdirSync(here, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((entry) =>
      entry.isDirectory() ? files(root, join(at, entry.name)) : entry.isFile() ? [join(at, entry.name)] : [],
    )
}
// 줄바꿈 방식(CRLF/LF)만 다른 것은 같은 내용으로 본다.
const digest = (file) =>
  createHash('sha256').update(readFileSync(file, 'utf8').replaceAll('\r\n', '\n')).digest('hex')

export function compare(here, there) {
  const mine = names.indexOf(repoName(here))
  const theirs = names.indexOf(repoName(there))
  if (mine < 0 || theirs < 0 || mine === theirs)
    throw Error('picbook과 wordverse 저장소 폴더를 하나씩 넘겨 주세요.')
  const problems = []
  for (const pair of shared) {
    const a = join(here, pair[mine])
    const b = join(there, pair[theirs])
    if (!existsSync(a) || !existsSync(b)) {
      problems.push({ file: pair[mine], reason: (existsSync(a) ? names[theirs] : names[mine]) + '에 없음' })
      continue
    }
    const left = files(a)
    const right = new Set(files(b))
    for (const rel of left) {
      const label = join(pair[mine], rel)
      if (!right.delete(rel)) problems.push({ file: label, reason: names[theirs] + '에 없음' })
      else if (digest(join(a, rel)) !== digest(join(b, rel)))
        problems.push({ file: label, reason: '내용이 다름' })
    }
    for (const rel of right) problems.push({ file: join(pair[mine], rel), reason: names[mine] + '에 없음' })
  }
  return problems
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.dirname, 'check-shared.mjs')) {
  const args = process.argv.slice(2)
  const warn = args.includes('--warn')
  const other = args.find((arg) => !arg.startsWith('--'))
  if (!other) {
    console.error('다른 저장소 폴더를 알려 주세요. 예: node scripts/check-shared.mjs ../wordverse')
    process.exit(2)
  }
  let problems
  try {
    problems = compare(resolve(import.meta.dirname, '..'), resolve(other))
  } catch (error) {
    console.error(error.message)
    process.exit(2)
  }
  if (!problems.length) console.log('공통 파일이 두 저장소에서 같아요.')
  for (const { file, reason } of problems) {
    // GitHub Actions에서는 실행 요약에 노란 경고로 뜬다.
    if (process.env.GITHUB_ACTIONS)
      console.log(`::warning file=${file},title=두 저장소의 공통 파일이 어긋남::${file} — ${reason}`)
    else console.log(`어긋남: ${file} — ${reason}`)
  }
  if (problems.length) {
    console.log(`\n공통 파일 ${problems.length}개가 어긋났어요. 한쪽에서 고친 내용을 다른 저장소에도 똑같이 옮겨 주세요.`)
    process.exit(warn ? 0 : 1)
  }
}
