// Prints the secret settings for alerts. Copy them into Vercel. Nothing is saved.
import { randomBytes } from 'node:crypto'
import { generateVAPIDKeys } from 'web-push'
const k = generateVAPIDKeys()
console.log(`VAPID_PUBLIC_KEY=${k.publicKey}\nVAPID_PRIVATE_KEY=${k.privateKey}\nCRON_SECRET=${randomBytes(24).toString('hex')}`)
