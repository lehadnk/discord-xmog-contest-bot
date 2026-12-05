import {config as dotenvInit} from 'dotenv';

import {CommandService} from "./services/command-service";
import {Database} from "sqlite3";
import {SqliteDbAdapter} from "./database/sqlite-db-adapter";
import {DbParticipantRepository} from "./repositories/db-participant-repository";
import {Client, Intents} from 'discord.js';
import * as path from 'path';

dotenvInit({path: path.resolve(__dirname, '../.env') });

let db = new Database('./db/prod-db.db3');
let adapter = new SqliteDbAdapter(db);
let participantRepository = new DbParticipantRepository(adapter);
let discordClient = new Client({
    intents: [
        Intents.FLAGS.GUILDS,
        Intents.FLAGS.GUILD_MESSAGES,
    ]
});

let commandService = new CommandService(participantRepository, discordClient, adapter);

if (process.argv.length < 3) {
    console.error("You should specify the command");
    process.exit(0);
}

let command = process.argv[2];
let args = process.argv.splice(0, 3);

discordClient.login(process.env.DISCORD_BOT_TOKEN).then(() => {
    commandService.run(command, args);
});