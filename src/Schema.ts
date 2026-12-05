import {IDbAdapter} from "./IDbAdapter";

export async function initSchema(db: IDbAdapter): Promise<void> {
    try {
        await db.run("CREATE TABLE participants\n" +
            "(\n" +
            "    id INTEGER PRIMARY KEY AUTOINCREMENT,\n" +
            "    name VARCHAR NOT NULL,\n" +
            "    realm VARCHAR NOT NULL,\n" +
            "    realmNormalized VARCHAR NOT NULL,\n" +
            "    imageUrl VARCHAR NOT NULL,\n" +
            "    discordUserId VARCHAR NOT NULL,\n" +
            "    isBanned BOOLEAN NOT NULL DEFAULT(0),\n" +
            "    CONSTRAINT uq_discordUSerId UNIQUE (discordUserId)\n" +
            ");");
    } catch (e) {} finally {}

    try {
        await db.run("CREATE TABLE votes\n" +
            "(\n" +
            "    id INTEGER PRIMARY KEY AUTOINCREMENT,\n" +
            "    participant_id INTEGER REFERENCES participants(id) NOT NULL,\n" +
            "    voter_discord_id VARCHAR NOT NULL,\n" +
            "    voter_discord_name VARCHAR NOT NULL,\n" +
            "    voter_created_at VARCHAR NOT NULL,\n" +
            "    CONSTRAINT uq_voter_participant UNIQUE (participant_id, voter_discord_id)\n" +
            ");");
    } catch (e) {} finally {}
}
