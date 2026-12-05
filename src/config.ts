export class ConfigError extends Error {
    constructor(readonly problems: readonly string[]) {
        super(`Invalid configuration:\n - ${problems.join('\n - ')}`);
        this.name = 'ConfigError';
    }
}

export type Env = Readonly<Record<string, string | undefined>>;

export interface ApiConfig {
    readonly dbPath: string;
    readonly apiPort: number;
    readonly isVotesPublic: boolean;
}

export interface BotConfig {
    readonly dbPath: string;
    readonly discordBotToken: string;
    readonly contestChannelName: string;
    readonly announcerIds: readonly string[];
    readonly contestStartsAt: number;
    readonly votingStartsAt: number;
    readonly contestEndsAt: number;
    readonly maxImageSizeMb: number;
    readonly messageLifeTimeMs: number;
    readonly imgurClientId: string;
    readonly imgurApiUrl: string;
}

const DEFAULT_DB_PATH = './db/prod-db.db3';
const DEFAULT_API_PORT = 9000;
const DEFAULT_MESSAGE_LIFETIME_MS = 10_000;
const DEFAULT_IMGUR_API_URL = 'https://api.imgur.com';

class Reader {
    readonly problems: string[] = [];

    constructor(private readonly env: Env) {}

    string(name: string, fallback?: string): string {
        const value = this.env[name]?.trim();
        if (value) {
            return value;
        }
        if (fallback === undefined) {
            this.problems.push(`${name} is required`);
            return '';
        }
        return fallback;
    }

    positiveNumber(name: string, fallback?: number): number {
        const raw = this.env[name]?.trim();
        if (!raw) {
            if (fallback === undefined) {
                this.problems.push(`${name} is required`);
                return 0;
            }
            return fallback;
        }
        const value = Number(raw);
        if (!Number.isFinite(value) || value <= 0) {
            this.problems.push(`${name} must be a positive number, got "${raw}"`);
            return 0;
        }
        return value;
    }

    boolean(name: string): boolean {
        return this.env[name]?.trim().toLowerCase() === 'true';
    }

    /** ISO date; an explicit UTC offset is strongly advised ("2026-12-06T21:00:00+03:00"). */
    timestamp(name: string): number {
        const raw = this.string(name);
        if (!raw) {
            return 0;
        }
        const value = Date.parse(raw);
        if (Number.isNaN(value)) {
            this.problems.push(`${name} is not a valid date, got "${raw}"`);
            return 0;
        }
        return value;
    }

    /** Discord ids exceed Number.MAX_SAFE_INTEGER, so they must be JSON *strings*. */
    snowflakeList(name: string): string[] {
        const raw = this.string(name);
        if (!raw) {
            return [];
        }
        let parsed: unknown;
        try {
            parsed = JSON.parse(raw);
        } catch {
            this.problems.push(`${name} must be a JSON array of strings, e.g. ["123456789012345678"]`);
            return [];
        }
        if (!Array.isArray(parsed) || !parsed.every((item): item is string => typeof item === 'string')) {
            this.problems.push(`${name} must be a JSON array of *strings* (numbers lose precision), got ${raw}`);
            return [];
        }
        return parsed;
    }
}

function finish<T>(reader: Reader, config: T): T {
    if (reader.problems.length > 0) {
        throw new ConfigError(reader.problems);
    }
    return config;
}

export function loadApiConfig(env: Env = process.env): ApiConfig {
    const reader = new Reader(env);
    return finish(reader, {
        dbPath: reader.string('DB_PATH', DEFAULT_DB_PATH),
        apiPort: reader.positiveNumber('API_PORT', DEFAULT_API_PORT),
        isVotesPublic: reader.boolean('IS_VOTES_PUBLIC'),
    });
}

export function loadBotConfig(env: Env = process.env): BotConfig {
    const reader = new Reader(env);
    const config: BotConfig = {
        dbPath: reader.string('DB_PATH', DEFAULT_DB_PATH),
        discordBotToken: reader.string('DISCORD_BOT_TOKEN'),
        contestChannelName: reader.string('CONTEST_CHANNEL_NAME'),
        announcerIds: reader.snowflakeList('CONTEST_ANNOUNCER_IDS'),
        contestStartsAt: reader.timestamp('CONTEST_STARTS_AT'),
        votingStartsAt: reader.timestamp('VOTING_STARTS_AT'),
        contestEndsAt: reader.timestamp('CONTEST_ENDS_AT'),
        maxImageSizeMb: reader.positiveNumber('MAX_IMAGE_SIZE_MB'),
        messageLifeTimeMs: reader.positiveNumber('MESSAGE_LIFE_SPAN', DEFAULT_MESSAGE_LIFETIME_MS),
        imgurClientId: reader.string('IMGUR_CLIENT_ID'),
        imgurApiUrl: reader.string('IMGUR_API_URL', DEFAULT_IMGUR_API_URL),
    };
    return finish(reader, config);
}
