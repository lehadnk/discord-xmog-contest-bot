import './env';
import {Client, GatewayIntentBits} from 'discord.js';
import {loadBotConfig} from './config';
import {SqliteDbAdapter} from './database/sqlite-db-adapter';
import {initSchema} from './database/schema';
import {DbParticipantRepository} from './repositories/db-participant-repository';
import {DbVoteRepository} from './repositories/db-vote-repository';
import {ContestSettings} from './dto/contest-settings';
import {ContestService} from './services/contest-service';
import {ImgurService} from './services/imgur-service';
import {DiscordService} from './services/discord-service';
import {DiscordController} from './controllers/discord-controller';
import {SyncParticipantMessages} from './commands/sync-participant-messages';
import {logger} from './logger';

async function main(): Promise<void> {
    const config = loadBotConfig();

    const db = await SqliteDbAdapter.open(config.dbPath);
    await initSchema(db);
    const participantRepository = new DbParticipantRepository(db);

    const discordClient = new Client({
        intents: [
            GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildMessages,
            // Privileged: must also be enabled for the bot in the Discord developer portal.
            GatewayIntentBits.MessageContent,
        ],
    });

    const controller = new DiscordController({
        contestService: new ContestService(
            participantRepository,
            new DbVoteRepository(db),
            new ContestSettings(config.contestStartsAt, config.contestEndsAt, config.votingStartsAt),
        ),
        imgurService: new ImgurService(config.imgurClientId, config.imgurApiUrl),
        syncCommand: new SyncParticipantMessages({
            participantRepository,
            discordClient,
            channelName: config.contestChannelName,
        }),
        announcerIds: config.announcerIds,
        maxImageSizeMb: config.maxImageSizeMb,
    });

    const service = new DiscordService({
        controller,
        client: discordClient,
        token: config.discordBotToken,
        contestChannelName: config.contestChannelName,
        messageLifeTimeMs: config.messageLifeTimeMs,
    });

    const shutdown = (signal: string) => {
        logger.info(`${signal} received, shutting down`);
        void discordClient.destroy();
        db.close()
            .then(() => {
                process.exit(0);
            })
            .catch((error: unknown) => {
                logger.error('Shutdown failed', error);
                process.exit(1);
            });
    };
    process.once('SIGINT', () => {
        shutdown('SIGINT');
    });
    process.once('SIGTERM', () => {
        shutdown('SIGTERM');
    });

    await service.start();
}

process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled promise rejection', reason);
});

main().catch((error: unknown) => {
    logger.error('Unable to start the bot', error);
    process.exit(1);
});
