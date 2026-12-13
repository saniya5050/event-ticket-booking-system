require('./setup');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Event = require('../src/models/Event');
const jwt = require('jsonwebtoken');

let userToken, adminToken, event;
beforeEach(async () => {
  const user = await User.create({ name: 'Test User', email: 'user@test.com', password: 'password123' });
  const admin = await User.create({ name: 'Admin', email: 'admin@test.com', password: 'password123', role: 'admin' });
  userToken = jwt.sign({ sub: user.id }, process.env.JWT_SECRET);
  adminToken = jwt.sign({ sub: admin.id }, process.env.JWT_SECRET);
  event = await Event.create({
    eventCode: 'EVT-001', name: 'Future Concert', venue: 'Main Hall', category: 'concert',
    startsAt: new Date(Date.now() + 86400000), ticketPrice: 100, seatsAvailable: 5
  });
});

describe('Authentication', () => {
  test('registers a user and never accepts a client-supplied admin role', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'New User', email: 'new@test.com', password: 'password123', role: 'admin'
    });
    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('user');
    expect(response.body.token).toBeTruthy();
  });
  test('rejects invalid login', async () => {
    expect((await request(app).post('/api/auth/login').send({ email: 'x@test.com', password: 'bad' })).status).toBe(401);
  });
});

describe('Events and booking rules', () => {
  test('requires an admin to create events', async () => {
    const response = await request(app).post('/api/events').set('Authorization', `Bearer ${userToken}`).send({
      eventCode: 'EVT-002', name: 'Another Event', venue: 'Hall', category: 'concert',
      startsAt: new Date(Date.now() + 86400000), ticketPrice: 50, seatsAvailable: 2
    });
    expect(response.status).toBe(403);
  });
  test('searches upcoming events and rejects invalid price ranges', async () => {
    const matches = await request(app).get('/api/events/search').query({ name: 'Future', category: 'concert', minPrice: 50, maxPrice: 150 });
    expect(matches.status).toBe(200);
    expect(matches.body.map(item => item.eventCode)).toContain('EVT-001');
    expect((await request(app).get('/api/events/search').query({ name: '.' })).body).toHaveLength(0);
    const invalid = await request(app).get('/api/events/search').query({ minPrice: 200, maxPrice: 100 });
    expect(invalid.status).toBe(400);
  });
  test('rejects duplicate event codes', async () => {
    const response = await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send({
      eventCode: 'EVT-001', name: 'Duplicate', venue: 'Hall', category: 'concert',
      startsAt: new Date(Date.now() + 86400000), ticketPrice: 50, seatsAvailable: 2
    });
    expect(response.status).toBe(409);
  });
  test('rejects overbooking without changing inventory', async () => {
    const response = await request(app).post(`/api/events/${event.id}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 6 });
    expect(response.status).toBe(409);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(5);
  });
  test('books and cancels tickets, restoring inventory', async () => {
    const booked = await request(app).post(`/api/events/${event.id}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 2 });
    expect(booked.status).toBe(201);
    expect(booked.body.totalPrice).toBe(200);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(3);
    const cancelled = await request(app).post(`/api/bookings/${booked.body._id}/cancel`).set('Authorization', `Bearer ${userToken}`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.status).toBe('cancelled');
    expect((await Event.findById(event.id)).seatsAvailable).toBe(5);
    const repeated = await request(app).post(`/api/bookings/${booked.body._id}/cancel`).set('Authorization', `Bearer ${userToken}`);
    expect(repeated.status).toBe(409);
  });
  test('prevents another user from cancelling a booking', async () => {
    const booked = await request(app).post(`/api/events/${event.id}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 1 });
    const otherUser = await User.create({ name: 'Other User', email: 'other@test.com', password: 'password123' });
    const otherToken = jwt.sign({ sub: otherUser.id }, process.env.JWT_SECRET);
    const response = await request(app).post(`/api/bookings/${booked.body._id}/cancel`).set('Authorization', `Bearer ${otherToken}`);
    expect(response.status).toBe(404);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(4);
  });
  test('rejects booking an event that has already started', async () => {
    const pastEvent = await Event.create({
      eventCode: 'EVT-PAST', name: 'Past Event', venue: 'Main Hall', category: 'concert',
      startsAt: new Date(Date.now() - 1000), ticketPrice: 100, seatsAvailable: 5
    });
    const response = await request(app).post(`/api/events/${pastEvent.id}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 1 });
    expect(response.status).toBe(400);
    expect((await Event.findById(pastEvent.id)).seatsAvailable).toBe(5);
  });
  test('rejects non-integer ticket quantities', async () => {
    const response = await request(app).post(`/api/events/${event.id}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 1.5 });
    expect(response.status).toBe(400);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(5);
  });
});
