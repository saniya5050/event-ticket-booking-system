const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const { protect, adminOnly } = require('../middleware/auth');
const events = require('../controllers/eventController');
const bookings = require('../controllers/bookingController');

router.get('/search', asyncHandler(events.search));
router.get('/', asyncHandler(events.list));
router.post('/', protect, adminOnly, asyncHandler(events.create));
router.put('/:id', protect, adminOnly, asyncHandler(events.update));
router.delete('/:id', protect, adminOnly, asyncHandler(events.remove));
router.post('/:id/book', protect, asyncHandler(bookings.book));
router.post('/:id/add-seats', protect, adminOnly, asyncHandler(events.addSeats));
module.exports = router;
