/**
 * Seed Data Script
 *
 * Populates the database with sample data for development/testing.
 * Run with: npx tsx scripts/seed-data.ts
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: './apps/backend/.env' });

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Sample players
const players = [
  { email: 'admin@example.com', name: 'Admin User', role: 'admin' },
  { email: 'organiser@example.com', name: 'Event Organiser', role: 'organiser' },
  { email: 'player1@example.com', name: 'John Smith', role: 'player' },
  { email: 'player2@example.com', name: 'Jane Doe', role: 'player' },
  { email: 'player3@example.com', name: 'Mike Johnson', role: 'player' },
  { email: 'player4@example.com', name: 'Sarah Williams', role: 'player' },
  { email: 'player5@example.com', name: 'Chris Brown', role: 'player' },
  { email: 'player6@example.com', name: 'Emily Davis', role: 'player' },
  { email: 'player7@example.com', name: 'David Wilson', role: 'player' },
  { email: 'player8@example.com', name: 'Lisa Anderson', role: 'player' },
  { email: 'player9@example.com', name: 'Tom Martinez', role: 'player' },
  { email: 'player10@example.com', name: 'Amy Garcia', role: 'player' },
];

// Sample ratings
const ratings = [1750, 1650, 1600, 1550, 1500, 1500, 1450, 1400, 1350, 1300, 1250, 1200];

async function seedUsers() {
  console.log('Seeding users...');

  for (let i = 0; i < players.length; i++) {
    const player = players[i];
    const password = 'password123'; // Default password for testing

    try {
      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: player.email,
        password,
        email_confirm: true,
        user_metadata: { full_name: player.name },
      });

      if (authError) {
        console.error(`Failed to create ${player.email}:`, authError.message);
        continue;
      }

      // Update profile with role
      await supabase
        .from('profiles')
        .update({ role: player.role })
        .eq('id', authData.user.id);

      // Set rating
      await supabase
        .from('player_statistics')
        .update({
          rating: ratings[i],
          matches_played: Math.floor(Math.random() * 20),
          matches_won: Math.floor(Math.random() * 15),
        })
        .eq('player_id', authData.user.id);

      console.log(`  ✓ Created ${player.name} (${player.role})`);
    } catch (error) {
      console.error(`  ✗ Failed to create ${player.name}:`, error);
    }
  }
}

async function seedEvents() {
  console.log('\nSeeding events...');

  // Get organiser
  const { data: organiser } = await supabase
    .from('profiles')
    .select('id')
    .eq('role', 'organiser')
    .single();

  if (!organiser) {
    console.error('No organiser found');
    return;
  }

  const events = [
    {
      title: 'Friday Night Doubles',
      description: 'Weekly doubles session for all skill levels',
      location: 'City Sports Center, Court 1-3',
      event_date: getNextFriday(),
      start_time: '19:00',
      end_time: '22:00',
      max_players: 16,
      num_courts: 3,
      match_type: 'doubles',
      status: 'published',
    },
    {
      title: 'Saturday Morning Singles',
      description: 'Competitive singles matches',
      location: 'University Gym',
      event_date: getNextSaturday(),
      start_time: '09:00',
      end_time: '12:00',
      max_players: 12,
      num_courts: 4,
      match_type: 'singles',
      status: 'published',
    },
    {
      title: 'Beginner Friendly Session',
      description: 'Perfect for newcomers to badminton',
      location: 'Community Center',
      event_date: getNextSunday(),
      start_time: '14:00',
      end_time: '17:00',
      max_players: 20,
      num_courts: 2,
      match_type: 'doubles',
      status: 'draft',
    },
  ];

  for (const event of events) {
    const { error } = await supabase
      .from('events')
      .insert({ ...event, organiser_id: organiser.id });

    if (error) {
      console.error(`  ✗ Failed to create "${event.title}":`, error.message);
    } else {
      console.log(`  ✓ Created "${event.title}"`);
    }
  }
}

async function seedEventPlayers() {
  console.log('\nAdding players to events...');

  // Get published events
  const { data: events } = await supabase
    .from('events')
    .select('id, title')
    .eq('status', 'published');

  // Get players
  const { data: playerProfiles } = await supabase
    .from('profiles')
    .select('id')
    .eq('role', 'player');

  if (!events || !playerProfiles) return;

  for (const event of events) {
    // Add random players to each event
    const shuffled = playerProfiles.sort(() => 0.5 - Math.random());
    const selectedPlayers = shuffled.slice(0, 8);

    for (const player of selectedPlayers) {
      await supabase.from('event_players').insert({
        event_id: event.id,
        player_id: player.id,
        status: 'approved',
        attendance: 'unknown',
      });
    }

    console.log(`  ✓ Added ${selectedPlayers.length} players to "${event.title}"`);
  }
}

// Helper functions
function getNextFriday(): string {
  const today = new Date();
  const daysUntilFriday = (5 - today.getDay() + 7) % 7 || 7;
  const nextFriday = new Date(today);
  nextFriday.setDate(today.getDate() + daysUntilFriday);
  return nextFriday.toISOString().split('T')[0];
}

function getNextSaturday(): string {
  const today = new Date();
  const daysUntilSaturday = (6 - today.getDay() + 7) % 7 || 7;
  const nextSaturday = new Date(today);
  nextSaturday.setDate(today.getDate() + daysUntilSaturday);
  return nextSaturday.toISOString().split('T')[0];
}

function getNextSunday(): string {
  const today = new Date();
  const daysUntilSunday = (7 - today.getDay()) % 7 || 7;
  const nextSunday = new Date(today);
  nextSunday.setDate(today.getDate() + daysUntilSunday);
  return nextSunday.toISOString().split('T')[0];
}

// Main
async function main() {
  console.log('🏸 Seeding Badminton Matchmaker Database\n');

  try {
    await seedUsers();
    await seedEvents();
    await seedEventPlayers();

    console.log('\n✅ Seeding complete!');
    console.log('\nTest accounts:');
    console.log('  Admin: admin@example.com / password123');
    console.log('  Organiser: organiser@example.com / password123');
    console.log('  Players: player1@example.com - player10@example.com / password123');
  } catch (error) {
    console.error('\n❌ Seeding failed:', error);
    process.exit(1);
  }
}

main();
