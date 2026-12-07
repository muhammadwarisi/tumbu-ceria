const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/

function parseUrl(input: string | null | undefined): URL | null {
  if (!input) return null
  let raw = input.trim()
  if (!raw) return null
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`
  try {
    return new URL(raw)
  } catch {
    return null
  }
}

function validId(value: string | null | undefined): string | null {
  if (!value) return null
  return YOUTUBE_ID_PATTERN.test(value) ? value : null
}

export function getYouTubeId(input: string | null | undefined): string | null {
  const url = parseUrl(input)
  if (!url) return null

  const host = url.hostname.replace(/^www\./i, '').toLowerCase()

  if (host === 'youtu.be') {
    return validId(url.pathname.split('/').filter(Boolean)[0])
  }

  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (url.pathname === '/watch') {
      return validId(url.searchParams.get('v'))
    }

    const parts = url.pathname.split('/').filter(Boolean)
    if (parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
      return validId(parts[1])
    }
  }

  return null
}

export function normalizeYouTubeUrl(input: string | null | undefined): string | null {
  const id = getYouTubeId(input)
  return id ? `https://www.youtube.com/watch?v=${id}` : null
}

export function youTubeEmbedUrl(input: string | null | undefined): string | null {
  const id = getYouTubeId(input)
  return id ? `https://www.youtube-nocookie.com/embed/${id}` : null
}

export function youTubeThumbnailUrl(input: string | null | undefined): string | null {
  const id = getYouTubeId(input)
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null
}

export function isYouTubeUrl(input: string | null | undefined): boolean {
  return getYouTubeId(input) !== null
}
