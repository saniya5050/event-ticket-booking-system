const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');

exports.book = async (req, res) => {
  const tickets = req.body.tickets;
  if (!Number.isInteger(tickets) || tickets < 1) return res.status(400).json({ message: 'Tickets must be a whole number of at least 1' });

  const session = await mongoose.startSession();
  let booking;
  try {
    await session.withTransaction(async () => {
      const event = await Event.findOneAndUpdate(
        { _id: req.params.id, startsAt: { $gt: new Date() }, seatsAvailable: { $gte: tickets } },
        { $inc: { seatsAvailable: -tickets } }, { returnDocument: 'after', session }
      );
      if (!event) {
        const exists = await Event.findById(req.params.id).session(session);
        if (!exists) throw Object.assign(new Error('Event not found'), { status: 404 });
        if (exists.startsAt <= new Date()) throw Object.assign(new Error('Past or started events cannot be booked'), { status: 400 });
        throw Object.assign(new Error('Not enough seats available'), { status: 409 });
      }
      [booking] = await Booking.create([{
        user: req.user.id, event: event.id, tickets,
        unitPrice: event.ticketPrice, totalPrice: event.ticketPrice * tickets
      }], { session });
    });
    res.status(201).json(await booking.populate('event'));
  } finally { await session.endSession(); }
};

exports.mine = async (req, res) => {
  const bookings = await Booking.find({ user: req.user.id }).populate('event').sort({ bookedAt: -1 });
  res.json(bookings);
};

exports.cancel = async (req, res) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const booking = await Booking.findOne({ _id: req.params.id, user: req.user.id }).populate('event').session(session);
      if (!booking) throw Object.assign(new Error('Booking not found'), { status: 404 });
      if (booking.status === 'cancelled') throw Object.assign(new Error('Booking has already been cancelled'), { status: 409 });
      if (!booking.event || booking.event.startsAt <= new Date()) throw Object.assign(new Error('Booking can only be cancelled before the event starts'), { status: 400 });
      booking.status = 'cancelled';
      await booking.save({ session });
      await Event.updateOne({ _id: booking.event._id }, { $inc: { seatsAvailable: booking.tickets } }, { session });
      result = booking;
    });
    res.json(result);
  } finally { await session.endSession(); }
};
