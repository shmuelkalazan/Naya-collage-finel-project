// HTTP layer for /api/admin/overview
import * as overviewService from '../services/overviewService.js';

// GET /api/admin/overview - counts, what needs attention, and how each class is doing
export async function getOverview(req, res) {
  res.json(await overviewService.getOverview());
}
