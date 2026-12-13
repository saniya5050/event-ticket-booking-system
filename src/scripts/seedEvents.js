require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Event = require('../models/Event');

function startsInDays(days, hour) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

const demoEvents = [
  {
    eventCode: 'DEMO-CONCERT-001',
    name: 'Neon Nights Live',
    venue: 'Phoenix Arena, Mumbai',
    category: 'concert',
    startsAt: startsInDays(7, 19),
    ticketPrice: 899,
    seatsAvailable: 240,
    description: 'An evening of live music, vibrant lights, and unforgettable performances.'
  },
  {
    eventCode: 'DEMO-CONFERENCE-001',
    name: 'Future Forward Summit',
    venue: 'Bharat Mandapam, New Delhi',
    category: 'conference',
    startsAt: startsInDays(14, 10),
    ticketPrice: 1499,
    seatsAvailable: 180,
    description: 'A full day of ideas and conversations about technology and what comes next.'
  },
  {
    eventCode: 'DEMO-THEATRE-001',
    name: 'The Last Monsoon',
    venue: 'Rang Shankara, Bengaluru',
    category: 'theatre',
    startsAt: startsInDays(21, 18),
    ticketPrice: 599,
    seatsAvailable: 96,
    description: 'A heartfelt new stage story about family, change, and coming home.'
  }
];

async function seedEvents() {
  try {
    await connectDB();
    for (const event of demoEvents) {
      const result = await Event.updateOne(
        { eventCode: event.eventCode },
        { $setOnInsert: event },
        { upsert: true }
      );
      console.log(result.upsertedCount ? `Added ${event.name}` : `Kept existing ${event.name}`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

seedEvents().catch(error => {
  console.error('Failed to seed sample events:', error);
  process.exitCode = 1;
});
