import { Router } from 'express';
import { PollController } from '../controllers/poll.controller';

const router = Router();
const pollController = new PollController();

router.get('/active', pollController.getActivePoll);
router.get('/history', pollController.getHistory);

export default router;
