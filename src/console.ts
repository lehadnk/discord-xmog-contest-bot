import './env';
import {Client, GatewayIntentBits} from 'discord.js';
import {loadBotConfig} from './config';
import {SqliteDbAdapter} from './database/sqlite-db-adapter';
import {initSchema} from './database/schema';
import {DbParticipantRepository} from './repositories/db-participant-repository';
import {SyncParticipantMessages} from './commands/sync-participant-messages';
import {CommandService} from './services/command-service';
import {logger} from './logger';

/** Usage: npm run console -- <command> [args...] */
async function main(): Promise<number> {
    const [commandName, ...args] = process.argv.slice(2);

    const config = loadBotConfig();
    const db = await SqliteDbAdapter.open(config.dbPath);
    await initSchema(db);

    const discordClient = new Client({intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages]});
    const commands = new CommandService([
        new SyncParticipantMessages({
            participantRepository: new DbParticipantRepository(db),
            discordClient,
            channelName: config.contestChannelName,
        }),
    ]);

    if (!commandName) {
        logger.error(`You should specify the command. Available: ${commands.names.join(', ')}`);
        return 1;
    }

    try {
        await discordClient.login(config.discordBotToken);
        return (await commands.run(commandName, args)) ? 0 : 1;
    } finally {
        await discordClient.destroy();
        await db.close();
    }
}

main()
    .then((code) => {
        process.exit(code);
    })
    .catch((error: unknown) => {
        logger.error('Command failed', error);
        process.exit(1);
    });
