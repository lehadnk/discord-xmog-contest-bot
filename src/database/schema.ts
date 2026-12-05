import type {DbAdapter} from './db-adapter';

/** Idempotent: safe to call on every start, an existing database is left untouched. */
export async function initSchema(db: DbAdapter): Promise<void> {
    await db.run(`
        CREATE TABLE IF NOT EXISTS participants (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name VARCHAR NOT NULL,
            realm VARCHAR NOT NULL,
            realmNormalized VARCHAR NOT NULL,
            imageUrl VARCHAR NOT NULL,
            discordUserId VARCHAR NOT NULL,
            isBanned BOOLEAN NOT NULL DEFAULT (0),
            CONSTRAINT uq_discordUSerId UNIQUE (discordUserId)
        )`);

    await db.run(`
        CREATE TABLE IF NOT EXISTS votes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            participant_id INTEGER REFERENCES participants(id) NOT NULL,
            voter_discord_id VARCHAR NOT NULL,
            voter_discord_name VARCHAR NOT NULL,
            voter_created_at VARCHAR NOT NULL,
            CONSTRAINT uq_voter_participant UNIQUE (participant_id, voter_discord_id)
        )`);
}
