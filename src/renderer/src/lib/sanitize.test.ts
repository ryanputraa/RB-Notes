// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { sanitizeHtml } from './sanitize'

describe('sanitizeHtml', () => {
  it('keeps the formatting the editor makes', () => {
    const note =
      '<h1>Title</h1><div><b>bold</b> <i>it</i> <strike>gone</strike></div>' +
      '<div><span class="cb">☑</span><s class="cb-strike">done item</s></div>' +
      '<div><span class="cb">☐</span>open item</div><ul><li>one</li></ul>'
    expect(sanitizeHtml(note)).toBe(note)
  })

  it('keeps safe links and drops the rest but keeps their text', () => {
    expect(sanitizeHtml('<a href="https://example.com">site</a>')).toBe(
      '<a href="https://example.com/">site</a>'
    )
    expect(sanitizeHtml('<a href="javascript:alert(1)">click</a>')).toBe('click')
    expect(sanitizeHtml('<a href="file:///C:/x.exe">run</a>')).toBe('run')
  })

  it('removes scripts, frames, images and event handlers', () => {
    expect(sanitizeHtml('a<script>alert(1)</script>b')).toBe('ab')
    expect(sanitizeHtml('<iframe src="https://evil.example"></iframe>x')).toBe('x')
    expect(sanitizeHtml('<img src=x onerror="alert(1)">y')).toBe('y')
    expect(sanitizeHtml('<b onclick="alert(1)" onmouseover="x()">t</b>')).toBe('<b>t</b>')
    expect(sanitizeHtml('<svg onload="alert(1)"><script>alert(1)</script></svg>')).toBe('')
  })

  it('drops styles and unknown classes so pasted text follows the theme', () => {
    expect(sanitizeHtml('<span style="color:black" class="MsoNormal cb">x</span>')).toBe(
      '<span class="cb">x</span>'
    )
    expect(sanitizeHtml('<font color="black">word</font>')).toBe('word')
  })

  it('keeps text that looks like markup as text', () => {
    expect(sanitizeHtml('&lt;script&gt;alert(1)&lt;/script&gt;')).toBe(
      '&lt;script&gt;alert(1)&lt;/script&gt;'
    )
  })

  it('handles empty input', () => {
    expect(sanitizeHtml('')).toBe('')
  })
})
