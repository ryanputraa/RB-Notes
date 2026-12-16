// Links in notes are opened with shell.openExternal, which hands the URL to
// whatever program the OS has registered for its scheme: file:, smb:,
// ms-msdt:, search-ms: and other handlers can run programs or open files.
// So only web and mail links are ever opened.

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:'])

export function safeExternalUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 2048) return null
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return null
  }
  if (!ALLOWED_PROTOCOLS.has(url.protocol)) return null
  if (url.protocol !== 'mailto:' && !url.hostname) return null
  if (url.username || url.password) return null
  return url.toString()
}
