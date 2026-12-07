import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { loadEnvConfig } from '@next/env'
import { PrismaClient } from '@prisma/client'
import { isStorageConfigured, uploadImageBuffer, uploadImageDataUrl } from '../lib/storage'
import { normalizeYouTubeUrl } from '../lib/youtube'

loadEnvConfig(process.cwd())

const prisma = new PrismaClient()
const apply = process.argv.includes('--apply')

const MIME_BY_EXTENSION: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
}

async function migrateImage(fileUrl: string) {
  if (fileUrl.startsWith('data:image/')) {
    return uploadImageDataUrl(fileUrl, 'legacy')
  }

  if (fileUrl.startsWith('/uploads/')) {
    const extension = fileUrl.split('.').pop()?.toLowerCase() || ''
    const contentType = MIME_BY_EXTENSION[extension]
    if (!contentType) throw new Error(`Format file tidak dikenal: ${fileUrl}`)
    const filePath = path.join(process.cwd(), 'public', fileUrl.replace(/^\/+/, ''))
    const buffer = await readFile(filePath)
    return uploadImageBuffer(buffer, contentType, 'legacy')
  }

  return null
}

async function main() {
  if (!isStorageConfigured()) {
    throw new Error('Set SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY sebelum menjalankan migrasi.')
  }

  const contents = await prisma.educationContent.findMany({
    select: { id: true, title: true, mediaType: true, fileUrl: true },
  })

  let migrated = 0
  let skipped = 0

  for (const content of contents) {
    if (!content.fileUrl) {
      skipped += 1
      continue
    }

    if (content.mediaType === 'Video') {
      const youtubeUrl = normalizeYouTubeUrl(content.fileUrl)
      if (!youtubeUrl || youtubeUrl === content.fileUrl) {
        skipped += 1
        continue
      }
      console.log(`${apply ? 'Memperbarui' : 'Akan memperbarui'} video: ${content.title}`)
      if (apply) {
        await prisma.educationContent.update({ where: { id: content.id }, data: { fileUrl: youtubeUrl } })
      }
      migrated += 1
      continue
    }

    if (content.mediaType !== 'Foto') {
      skipped += 1
      continue
    }

    if (content.fileUrl.startsWith('http://') || content.fileUrl.startsWith('https://')) {
      skipped += 1
      continue
    }

    try {
      console.log(`${apply ? 'Mengunggah' : 'Akan mengunggah'} gambar: ${content.title}`)
      if (apply) {
        const publicUrl = await migrateImage(content.fileUrl)
        if (publicUrl && publicUrl !== content.fileUrl) {
          await prisma.educationContent.update({ where: { id: content.id }, data: { fileUrl: publicUrl } })
          migrated += 1
        } else {
          skipped += 1
        }
      } else {
        migrated += 1
      }
    } catch (err) {
      console.warn(`[skip] ${content.title}: ${err instanceof Error ? err.message : String(err)}`)
      skipped += 1
    }
  }

  console.log(`${apply ? 'Selesai' : 'Dry run selesai'}: ${migrated} dimigrasi, ${skipped} dilewati.`)
  if (!apply) console.log('Jalankan dengan --apply untuk benar-benar mengunggah dan memperbarui database.')
}

main()
  .then(() => prisma.$disconnect())
  .catch(async err => {
    console.error(err)
    await prisma.$disconnect()
    process.exit(1)
  })
