/**
 * @type {import('electron-builder').Configuration}
 */
module.exports = {
  appId: 'com.rb.notes',
  productName: 'RB Notes',
  copyright: 'Copyright © 2026 Ryan Budianto',
  directories: {
    buildResources: 'build',
    output: 'dist'
  },
  files: ['out/**/*'],
  extraResources: [
    { from: 'build/icon.ico', to: 'icon.ico' }
  ],
  artifactName: 'RB Notes ${version}.${ext}',
  win: {
    target: [
      { target: 'squirrel', arch: ['x64'] },
      { target: 'portable', arch: ['x64'] }
    ],
    icon: 'build/icon.ico'
  },
  squirrelWindows: {
    useAppIdAsId: true,
    setupExe: 'RB Notes Setup.exe'
  },
  mac: {
    target: [{ target: 'dmg', arch: ['x64', 'arm64'] }],
    icon: 'build/icon.icns',
    category: 'public.app-category.productivity'
  },
  linux: {
    target: ['AppImage'],
    category: 'Utility'
  }
}
