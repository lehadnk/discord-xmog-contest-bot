import {createServer, type IncomingMessage, type Server, type ServerResponse} from 'node:http';
import type {AddressInfo} from 'node:net';
import type {DbAdapter} from '../database/db-adapter';
import type {ResultsRepository} from '../repositories/results-repository';
import {logger} from '../logger';

export interface SiteServiceOptions {
    db: DbAdapter;
    results: ResultsRepository;
    /** 0 picks a free port (tests). */
    port: number;
    /** When false the API hides vote counts and voters until the winners are announced. */
    isVotesPublic: boolean;
}

interface Reply {
    status: number;
    body: unknown;
}

const NOT_FOUND: Reply = {status: 404, body: {error: true, errorMessage: 'Not found'}};
const BAD_REQUEST: Reply = {status: 400, body: {error: true, errorMessage: 'Bad request'}};

const ok = (data: unknown): Reply => ({status: 200, body: {error: false, errorMessage: null, data}});

export class SiteService {
    private server: Server | undefined;

    constructor(private readonly options: SiteServiceOptions) {}

    /** The port actually listened on. */
    get port(): number {
        if (!this.server) {
            throw new Error('Site service is not started');
        }
        return (this.server.address() as AddressInfo).port;
    }

    async start(): Promise<Server> {
        const server = createServer((req, res) => {
            this.handle(req, res).catch((error: unknown) => {
                logger.error('Unhandled API error', error);
                if (!res.headersSent) {
                    this.send(res, {status: 500, body: {error: true, errorMessage: 'Internal server error'}});
                }
            });
        });

        await new Promise<void>((resolve, reject) => {
            server.once('error', reject);
            server.listen(this.options.port, () => {
                server.off('error', reject);
                resolve();
            });
        });

        this.server = server;
        logger.info(`Website API is up, listening on :${String(this.port)}`);
        return server;
    }

    async stop(): Promise<void> {
        const server = this.server;
        this.server = undefined;
        if (!server) {
            return;
        }
        await new Promise<void>((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
            server.closeIdleConnections();
        });
    }

    private async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
        if (req.method === 'OPTIONS') {
            this.send(res, {status: 204, body: undefined});
            return;
        }

        if (req.method !== 'GET' && req.method !== 'HEAD') {
            this.send(res, {status: 405, body: {error: true, errorMessage: 'Method not allowed'}});
            return;
        }

        const segments = new URL(req.url ?? '/', 'http://localhost').pathname.split('/').filter(Boolean);
        this.send(res, await this.route(segments));
    }

    private async route(segments: string[]): Promise<Reply> {
        const [resource, id, ...rest] = segments;
        if (rest.length > 0) {
            return NOT_FOUND;
        }

        if (resource === undefined) {
            return NOT_FOUND;
        }

        switch (resource) {
            case 'health':
                await this.options.db.value('SELECT 1');
                return ok({status: 'ok'});
            case 'participants':
                return ok(await this.participants());
            case 'participant':
                return this.participantVoters(id);
            default:
                return NOT_FOUND;
        }
    }

    private async participants(): Promise<unknown[]> {
        const ranking = await this.options.results.getRanking();
        // Exactly what the website needs: no Discord ids or moderation flags leave the server.
        return ranking.map((participant) => ({
            id: participant.id,
            name: participant.name,
            realm: participant.realm,
            imageUrl: participant.imageUrl,
            votes: this.options.isVotesPublic ? participant.votes : null,
        }));
    }

    private async participantVoters(id: string | undefined): Promise<Reply> {
        if (!this.options.isVotesPublic || id === undefined || !/^\d+$/.test(id)) {
            return BAD_REQUEST;
        }

        const voters = await this.options.results.getVoters(Number(id));
        return ok(
            voters.map((voter) => ({
                voter_discord_name: voter.voterName,
                disqualified: voter.isDisqualified ? 1 : 0,
            })),
        );
    }

    private send(res: ServerResponse, reply: Reply): void {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', '*');

        if (reply.body === undefined) {
            res.writeHead(reply.status).end();
            return;
        }

        res.writeHead(reply.status, {'Content-Type': 'application/json'}).end(JSON.stringify(reply.body));
    }
}
