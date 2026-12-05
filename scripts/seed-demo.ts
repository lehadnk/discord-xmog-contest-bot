// Demo seed: fills the database with fake participants and votes (no Discord needed).
// DESTROYS existing participants and votes. Usage: npm run seed-demo
import '../src/env';
import {loadApiConfig} from '../src/config';
import {SqliteDbAdapter} from '../src/database/sqlite-db-adapter';
import {initSchema} from '../src/database/schema';

const NAMES = [
    'Arthas',
    'Jaina',
    'Thrall',
    'Sylvanas',
    'Illidan',
    'Tyrande',
    'Varian',
    'Anduin',
    'Garrosh',
    'Malfurion',
];
const REALMS = ['Гордунни', 'Свежеватель Душ', 'Ясеневый лес'];

async function main(): Promise<void> {
    const db = await SqliteDbAdapter.open(loadApiConfig().dbPath);
    await initSchema(db);
    await db.run('DELETE FROM votes');
    await db.run('DELETE FROM participants');

    for (const [i, name] of NAMES.entries()) {
        const realm = REALMS[i % REALMS.length] ?? '';
        await db.run(
            'INSERT INTO participants (name, realm, realmNormalized, imageUrl, discordUserId) VALUES (?1, ?2, ?3, ?4, ?5)',
            {
                1: name,
                2: realm,
                3: realm.toLowerCase(),
                4: `https://picsum.photos/seed/xmog${String(i)}/600/400`,
                5: `u${String(i)}`,
            },
        );
        for (let voter = 0; voter < (NAMES.length - i) * 2; voter++) {
            await db.run(
                'INSERT INTO votes (participant_id, voter_discord_id, voter_discord_name, voter_created_at) VALUES (?1, ?2, ?3, ?4)',
                {1: i + 1, 2: `voter${String(voter)}`, 3: `Voter${String(voter)}`, 4: '1500000000000'},
            );
        }
    }

    await db.close();
    console.log('seeded'); // eslint-disable-line no-console -- a CLI script reporting to its user
}

main().catch((error: unknown) => {
    console.error(error); // eslint-disable-line no-console -- a CLI script reporting to its user
    process.exit(1);
});
