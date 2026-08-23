import authHandler from '../auth.js'

export default async function handler(req: any, res: any) {
  return authHandler(req, res)
}
