import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../lib/password'

const prisma = new PrismaClient()

const INITIAL_ARTICLES = [
  {
    title: 'Membangun rutinitas tidur yang sehat',
    category: 'Kesehatan',
    timeLabel: '5 min baca',
    color: 'mint',
    description:
      'Rutinitas tidur yang konsisten membantu anak merasa tenang, nyaman, dan lebih mudah terlelap. Mulai dengan mandi air hangat, membacakan buku cerita, dan meredupkan lampu kamar 30 menit sebelum jam tidur untuk menciptakan suasana rileks.',
  },
  {
    title: 'Ide aktivitas bermain untuk usia 3-5 tahun',
    category: 'Aktivitas',
    timeLabel: '7 min baca',
    color: 'peach',
    description:
      'Aktivitas sensori dan motorik seperti bermain plastisin/playdough, menyusun balok kayu, dan mewarnai bersama dapat mengasah kreativitas, koordinasi mata-tangan, serta kemampuan fokus si Kecil.',
  },
  {
    title: 'Mengenal tanda tumbuh kembang anak',
    category: 'Perkembangan',
    timeLabel: '6 min baca',
    color: 'lavender',
    description:
      'Setiap anak bertumbuh dengan ritme uniknya masing-masing. Pantau tonggak capaian motorik kasar, motorik halus, bahasa/komunikasi, dan sosial-emosional secara berkala melalui tes KPSP dan catatan perkembangan mandiri.',
  },
]

const INITIAL_QUESTIONS = [
  {
    questionText: 'Seberapa sering anak membaca buku?',
    questionType: 'MULTIPLE_CHOICE',
    optionsJson: JSON.stringify(['Tidak pernah', 'Jarang', 'Kadang-kadang', 'Sering']),
    required: true,
    active: true,
    sortOrder: 1,
  },
  {
    questionText: 'Ceritakan kebiasaan anak yang ingin dipantau',
    questionType: 'PARAGRAPH',
    optionsJson: '[]',
    required: false,
    active: true,
    sortOrder: 2,
  },
]

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin321').trim()
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Password321'
  if (!process.env.SEED_ADMIN_PASSWORD) {
    console.warn('[seed] SEED_ADMIN_PASSWORD belum diset; memakai password default. Ganti sebelum production.')
  }
  const existingAdmin = await prisma.user.findFirst({ where: { role: 'admin' } })

  if (!existingAdmin) {
    const emailTaken = await prisma.user.findUnique({ where: { email: adminEmail } })
    if (emailTaken) {
      console.warn(`[seed] Email ${adminEmail} sudah dipakai akun non-admin. Admin tidak dibuat.`)
    } else {
      await prisma.user.create({
        data: {
          email: adminEmail,
          name: 'Admin Tumbuh Ceria',
          phone: '',
          role: 'admin',
          status: 'active',
          passwordHash: await hashPassword(adminPassword),
        },
      })
      console.log(`[seed] Admin dibuat: ${adminEmail}`)
    }
  } else {
    console.log(`[seed] Admin sudah ada (${existingAdmin.email}); password tidak diubah.`)
  }

  if ((await prisma.educationContent.count()) === 0) {
    await prisma.educationContent.createMany({ data: INITIAL_ARTICLES })
    console.log('[seed] Konten edukasi awal dibuat.')
  }

  if ((await prisma.pretestQuestion.count()) === 0) {
    await prisma.pretestQuestion.createMany({
      data: INITIAL_QUESTIONS.map(question => ({ ...question, category: 'Pre-Test' })),
    })
    console.log('[seed] Pertanyaan Pre-Test awal dibuat.')
  }

  await prisma.appSetting.upsert({
    where: { key: 'initial_seed' },
    update: {},
    create: { key: 'initial_seed', value: '1' },
  })
}

main()
  .then(() => prisma.$disconnect())
  .catch(async err => {
    console.error(err)
    await prisma.$disconnect()
    process.exit(1)
  })
