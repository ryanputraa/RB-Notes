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
  files: [
    'out/**/*',
    { from: 'assets', to: 'assets', filter: ['logo.ico'] }
  ],
  win: {
    target: [
      { target: 'squirrel', arch: ['x64'] }
    ],
    icon: 'build/icon.ico'
  },
  squirrelWindows: {
    iconUrl: 'https://raw.githubusercontent.com/ryanbudianto/RB-Notes/master/build/icon.ico',
    useAppIdAsId: true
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
