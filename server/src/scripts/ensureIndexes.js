/**
 * Phase 18 — DB Index Verification Script
 * Run via: node src/scripts/ensureIndexes.js
 * Ensures all performance-critical indexes exist.
 */
import { connectDB }   from '../config/db.js';
import User            from '../models/User.js';
import Profile         from '../models/Profile.js';
import Resume          from '../models/Resume.js';
import Journey         from '../models/Journey.js';
import GapReport       from '../models/GapReport.js';
import MockSession     from '../models/MockSession.js';
import ReadinessReport from '../models/ReadinessReport.js';
import Application     from '../models/Application.js';
import Notification    from '../models/Notification.js';
import CoachThread     from '../models/CoachThread.js';
import Roadmap         from '../models/Roadmap.js';

async function ensureIndexes() {
  await connectDB();
  console.log('🔍 Ensuring DB indexes...\n');

  const models = [
    { name: 'User',            model: User },
    { name: 'Profile',         model: Profile },
    { name: 'Resume',          model: Resume },
    { name: 'Journey',         model: Journey },
    { name: 'GapReport',       model: GapReport },
    { name: 'MockSession',     model: MockSession },
    { name: 'ReadinessReport', model: ReadinessReport },
    { name: 'Application',     model: Application },
    { name: 'Notification',    model: Notification },
    { name: 'CoachThread',     model: CoachThread },
    { name: 'Roadmap',         model: Roadmap },
  ];

  for (const { name, model } of models) {
    try {
      await model.createIndexes();
      const indexes = await model.collection.indexes();
      console.log(`✅ ${name}: ${indexes.length} index(es)`);
      indexes.forEach(idx => {
        const fields = Object.keys(idx.key).join(', ');
        console.log(`   - { ${fields} } ${idx.unique ? '[unique]' : ''} ${idx.sparse ? '[sparse]' : ''}`);
      });
      console.log('');
    } catch (err) {
      console.error(`❌ ${name}: ${err.message}`);
    }
  }

  console.log('✅ Index sync complete');
  process.exit(0);
}

ensureIndexes().catch(err => {
  console.error('Fatal:', err.message);
  process.exit(1);
});

