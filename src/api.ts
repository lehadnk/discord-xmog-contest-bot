import './env';
import {loadApiConfig} from './config';
import {SqliteDbAdapter} from './database/sqlite-db-adapter';
import {initSchema} from './database/schema';
import {DbResultsRepository} from './repositories/db-results-repository';
import {SiteService} from './services/site-service';
import {logger} from './logger';

async function main(): Promise<void> {
    const config = loadApiConfig();
    const db = await SqliteDbAdapter.open(config.dbPath);
    await initSchema(db);

    const site = new SiteService({
        db,
        results: new DbResultsRepository(db),
        port: config.apiPort,
        isVotesPublic: config.isVotesPublic,
    });
    await site.start();

    const shutdown = (signal: string) => {
        logger.info(`${signal} received, shutting down`);
        site.stop()
            .then(() => db.close())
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
}

main().catch((error: unknown) => {
    logger.error('Unable to start the website API', error);
    process.exit(1);
});
