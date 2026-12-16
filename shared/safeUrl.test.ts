import { describe, expect, it } from 'vitest'
import { safeExternalUrl } from './safeUrl'

describe('safeExternalUrl', () => {
  it('lets web and mail links through', () => {
    expect(safeExternalUrl('https://example.com/a?b=1')).toBe('https://example.com/a?b=1')
    expect(safeExternalUrl('http://example.com')).toBe('http://example.com/')
    expect(safeExternalUrl('mailto:someone@example.com')).toBe('mailto:someone@example.com')
    expect(safeExternalUrl('  https://example.com  ')).toBe('https://example.com/')
  })

  it('blocks schemes that can open files or run programs', () => {
    for (const url of [
      'file:///C:/Windows/System32/calc.exe',
      'smb://host/share',
      'ms-msdt:/id PCWDiagnostic',
      'search-ms:query=x',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox',
      'ftp://example.com'
    ]) {
      expect(safeExternalUrl(url), url).toBeNull()
    }
  })

  it('blocks junk, relative paths and credentials in the address', () => {
    expect(safeExternalUrl('')).toBeNull()
    expect(safeExternalUrl('not a url')).toBeNull()
    expect(safeExternalUrl('/relative/path')).toBeNull()
    expect(safeExternalUrl(42)).toBeNull()
    expect(safeExternalUrl(null)).toBeNull()
    expect(safeExternalUrl('https://user:pass@example.com')).toBeNull()
    expect(safeExternalUrl('https://example.com/' + 'a'.repeat(3000))).toBeNull()
  })
})
