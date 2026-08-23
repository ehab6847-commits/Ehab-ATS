import activityHandler from './activity.js'

export default async function handler(req: any, res: any) {
  req.url = '/api/activity?action=stats'
  return activityHandler(req, res)
}
