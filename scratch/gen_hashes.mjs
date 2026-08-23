import { hashPassword } from '../api/_lib/crypto.ts'

async function genHashes() {
  const keys = ['EHAB-ATS-2025', 'ehab1234', 'specialist2026', 'sp_ehab2026']
  for (const k of keys) {
    const res = await hashPassword(k)
    console.log(`Key: "${k}" -> hash: "${res.hash}", salt: "${res.salt}"`)
  }
}

genHashes().catch(console.error)
