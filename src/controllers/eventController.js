const Event = require('../models/Event');

const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.list = async (req, res) => {
  const events = await Event.find({ startsAt: { $gt: new Date() } }).sort({ startsAt: 1 });
  res.json(events);
};

exports.search = async (req, res) => {
  const { name, venue, category, from, to, minPrice, maxPrice } = req.query;
  const dateFrom = from ? new Date(from) : null;
  const dateTo = to ? new Date(to) : null;
  const priceMin = minPrice !== undefined ? Number(minPrice) : null;
  const priceMax = maxPrice !== undefined ? Number(maxPrice) : null;
  if ((dateFrom && Number.isNaN(dateFrom.getTime())) || (dateTo && Number.isNaN(dateTo.getTime())) ||
      (dateFrom && dateTo && dateFrom > dateTo)) {
    return res.status(400).json({ message: 'Provide a valid date range' });
  }
  if ((priceMin !== null && (!Number.isFinite(priceMin) || priceMin < 0)) ||
      (priceMax !== null && (!Number.isFinite(priceMax) || priceMax < 0)) ||
      (priceMin !== null && priceMax !== null && priceMin > priceMax)) {
    return res.status(400).json({ message: 'Provide a valid price range' });
  }
  const filter = { startsAt: { $gt: new Date() } };
  if (name) filter.name = { $regex: escapeRegex(String(name)), $options: 'i' };
  if (venue) filter.venue = { $regex: escapeRegex(String(venue)), $options: 'i' };
  if (category) filter.category = category;
  if (from || to) {
    filter.startsAt = { $gt: new Date(), ...(dateFrom ? { $gte: dateFrom } : {}), ...(dateTo ? { $lte: dateTo } : {}) };
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.ticketPrice = { ...(priceMin !== null ? { $gte: priceMin } : {}), ...(priceMax !== null ? { $lte: priceMax } : {}) };
  }
  const events = await Event.find(filter).sort({ startsAt: 1 });
  res.json(events);
};

exports.create = async (req, res) => {
  const { eventCode, name, venue, category, startsAt, ticketPrice, seatsAvailable } = req.body;
  if (!eventCode || !name || !venue || !category || !startsAt || ticketPrice === undefined || seatsAvailable === undefined)
    return res.status(400).json({ message: 'All required event fields must be provided' });
  if (!Number.isInteger(Number(seatsAvailable)) || Number(seatsAvailable) < 0 ||
      !Number.isFinite(Number(ticketPrice)) || Number(ticketPrice) < 0 || Number.isNaN(new Date(startsAt).getTime()))
    return res.status(400).json({ message: 'Invalid date, ticket price or seat count' });
  if (new Date(startsAt) <= new Date()) return res.status(400).json({ message: 'Event must be scheduled in the future' });
  const event = await Event.create({ ...req.body, eventCode: eventCode.toUpperCase(), ticketPrice: Number(ticketPrice), seatsAvailable: Number(seatsAvailable) });
  res.status(201).json(event);
};

exports.update = async (req, res) => {
  const updates = {};
  const allowedFields = ['eventCode', 'name', 'venue', 'category', 'startsAt', 'ticketPrice', 'seatsAvailable', 'description', 'imageUrl'];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  if (updates.eventCode !== undefined) updates.eventCode = String(updates.eventCode).trim().toUpperCase();
  if (updates.startsAt !== undefined &&
      (Number.isNaN(new Date(updates.startsAt).getTime()) || new Date(updates.startsAt) <= new Date())) {
    return res.status(400).json({ message: 'Event must be scheduled in the future' });
  }
  if (updates.ticketPrice !== undefined) {
    updates.ticketPrice = Number(updates.ticketPrice);
    if (!Number.isFinite(updates.ticketPrice) || updates.ticketPrice < 0)
      return res.status(400).json({ message: 'Ticket price must be a non-negative number' });
  }
  if (updates.seatsAvailable !== undefined) {
    updates.seatsAvailable = Number(updates.seatsAvailable);
    if (!Number.isInteger(updates.seatsAvailable) || updates.seatsAvailable < 0)
      return res.status(400).json({ message: 'Available seats must be a non-negative whole number' });
  }
  const event = await Event.findByIdAndUpdate(req.params.id, updates, { returnDocument: 'after', runValidators: true });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  res.json(event);
};

exports.remove = async (req, res) => {
  const event = await Event.findByIdAndDelete(req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found' });
  res.json({ message: 'Event deleted' });
};

exports.addSeats = async (req, res) => {
  const seats = Number(req.body.seats);
  if (!Number.isInteger(seats) || seats < 1) return res.status(400).json({ message: 'Seats must be a whole number of at least 1' });
  const event = await Event.findByIdAndUpdate(req.params.id, { $inc: { seatsAvailable: seats } }, { returnDocument: 'after' });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  res.json(event);
};
