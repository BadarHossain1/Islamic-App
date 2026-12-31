import { subscribe, unsubscribe } from '../server/handlers.js'
export const POST = (req: Request) => subscribe(req)
export const DELETE = (req: Request) => unsubscribe(req)
