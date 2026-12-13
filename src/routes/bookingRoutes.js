const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const { protect } = require('../middleware/auth');
const bookings = require('../controllers/bookingController');
router.get('/me', protect, asyncHandler(bookings.mine));
router.post('/:id/cancel', protect, asyncHandler(bookings.cancel));
module.exports = router;
