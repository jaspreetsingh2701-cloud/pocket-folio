import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync } from 'node:fs'
import { platform } from 'node:process'

const windows = platform === 'win32'
const wrapper = windows ? ['/d', '/c', 'gradlew.bat'] : ['gradlew']
execFileSync(
  windows ? 'cmd.exe' : 'bash',
  [...wrapper, ':app:clean', ':app:assembleRelease', ':app:bundleRelease'],
  { cwd: 'android', stdio: 'inherit' },
)

// Stage only the four files needed by the isolated signing job.
const outputs = 'android/app/build/outputs'
const unsigned = outputs + '/unsigned'
mkdirSync(unsigned)
copyFileSync(outputs + '/apk/release/app-release-unsigned.apk', unsigned + '/app.apk')
copyFileSync(outputs + '/bundle/release/app-release.aab', unsigned + '/app.aab')
copyFileSync(outputs + '/mapping/release/mapping.txt', unsigned + '/mapping.txt')
copyFileSync('dist/version.json', unsigned + '/version.json')
