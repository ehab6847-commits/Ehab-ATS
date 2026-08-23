import activityHandler from './activity.js'

export default async function handler(req: any, res: any) {
  return activityHandler(req, res)
}
