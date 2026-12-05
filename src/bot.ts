import {config as dotenvInit} from 'dotenv';
import {DiscordService} from "./services/discord-service";
import {Database} from "sqlite3";
import {SqliteDbAdapter} from "./database/sqlite-db-adapter";
import {DbParticipantRepository} from "./repositories/db-participant-repository";
import {DbVoteRepository} from "./repositories/db-vote-repository";
import {ContestSettings} from "./dto/contest-settings";
import {ContestService} from "./services/contest-service";
import {Client, Intents} from "discord.js";
import {DiscordController} from "./controllers/discord-controller";
import * as path from 'path';
import {ImgurService} from "./services/imgur-service";
import SyncParticipantMessages from "./commands/sync-participant-messages";

dotenvInit({path: path.resolve(__dirname, '../.env') });

let announcerIds = JSON.parse(process.env.CONTEST_ANNOUNCER_IDS);
let contestStartTime = Date.parse(process.env.CONTEST_STARTS_AT);
let contestEndTime = Date.parse(process.env.CONTEST_ENDS_AT);
let votingStartTime = Date.parse(process.env.VOTING_STARTS_AT);

let db = new Database('./db/prod-db.db3');
let adapter = new SqliteDbAdapter(db);
let participantRepository = new DbParticipantRepository(adapter);
let votesRepository = new DbVoteRepository(adapter);
let contestSettings = new ContestSettings(contestStartTime, contestEndTime, votingStartTime);
let contestService = new ContestService(participantRepository, votesRepository, contestSettings);
let imgurService = new ImgurService();

let discordClient = new Client({
    intents: [
        Intents.FLAGS.GUILDS,
        Intents.FLAGS.GUILD_MESSAGES,
    ]
});

let syncer = new SyncParticipantMessages();
syncer.db = adapter;
syncer.participantRepository = participantRepository;
syncer.discordClient = discordClient;

let discordController = new DiscordController(contestService, announcerIds, imgurService, syncer);

let service = new DiscordService(
    contestService,
    discordController,
    discordClient,
    process.env.DISCORD_BOT_TOKEN,
    process.env.CONTEST_CHANNEL_NAME
);

service.start();