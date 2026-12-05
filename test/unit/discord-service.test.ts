import {EventEmitter} from 'events';
import {Collection, MessageFlags} from 'discord.js';
import type {DiscordMessage} from '../../src/dto/discord-message';
import {DiscordService} from '../../src/services/discord-service';
import {DiscordControllerResponse} from '../../src/dto/discord-controller-response';
import {type VoteForParticipantRequest} from '../../src/dto/requests/vote-for-participant-request';
import {makeMessage} from '../helpers/factories';

const CHANNEL = 'xmog-contest-test';

function fakeChannel(name = CHANNEL) {
    return {name, isSendable: () => true, send: vi.fn(async (_p: any) => ({delete: vi.fn()}))};
}

function fakeGuild(id: string, channel = fakeChannel()) {
    return {id, name: 'guild-' + id, channels: {cache: new Collection<string, any>([['c' + id, channel]])}, channel};
}

function fakeClient(guilds: any[]) {
    const client: any = new EventEmitter();
    client.guilds = {cache: new Collection<string, any>(guilds.map((g) => [g.id, g]))};
    client.login = vi.fn(async () => 'ok');
    return client;
}

function incoming(guild: any, over: any = {}) {
    return {
        channel: guild.channel,
        author: {
            id: '208939653426839552',
            createdAt: new Date('2020-01-01'),
            bot: false,
            username: 'user',
            displayAvatarURL: () => 'http://avatar',
        },
        member: {displayName: 'Nick'},
        guild,
        content: 'Селанаар - Азурегос',
        attachments: new Collection<string, any>([['a', {name: 'pic.png', url: 'http://cdn/pic.png', size: 1000}]]),
        delete: vi.fn(async () => {}),
        ...over,
    };
}

function boot(controller: any, guilds: any[]) {
    const client = fakeClient(guilds);
    const service = new DiscordService({
        controller: controller,
        client: client,
        token: 'token',
        contestChannelName: CHANNEL,
        messageLifeTimeMs: 10_000,
    });
    return {client, service};
}

const flush = () => new Promise((r) => setImmediate(r));

describe('DiscordService', () => {
    beforeEach(() => {
        vi.spyOn(console, 'info').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('logs in with the configured token', async () => {
        const {client, service} = boot({}, []);
        await service.start();
        expect(client.login).toHaveBeenCalledWith('token');
    });

    describe('messageCreate', () => {
        it('ignores other channels and bots', async () => {
            const g1 = fakeGuild('1');
            const controller = {dispatch: vi.fn()};
            const {client} = boot(controller, [g1]);

            client.emit('messageCreate', incoming(g1, {channel: fakeChannel('general')}));
            client.emit('messageCreate', incoming(g1, {author: {...incoming(g1).author, bot: true}}));
            await flush();

            expect(controller.dispatch).not.toHaveBeenCalled();
        });

        it('translates a discord message into a DiscordMessage for the controller', async () => {
            const g1 = fakeGuild('1');
            const controller = {
                dispatch: vi.fn(async (_msg: DiscordMessage) => new DiscordControllerResponse(null, null, false)),
            };
            const {client} = boot(controller, [g1]);

            client.emit('messageCreate', incoming(g1));
            await flush();

            const dispatched = controller.dispatch.mock.calls[0]![0] as any;
            expect(dispatched).toMatchObject({
                authorId: '208939653426839552',
                authorName: 'Nick',
                serverId: '1',
                message: 'Селанаар - Азурегос',
            });
            expect(dispatched.attachedImages.map((a: any) => a.imageUrl)).toEqual(['http://cdn/pic.png']);
        });

        it('only forwards image attachments', async () => {
            const g1 = fakeGuild('1');
            const controller = {
                dispatch: vi.fn(async (_msg: DiscordMessage) => new DiscordControllerResponse(null, null, false)),
            };
            const {client} = boot(controller, [g1]);
            const attachments = new Collection<string, any>([
                ['a', {name: 'doc.pdf', url: 'http://cdn/doc.pdf', size: 1}],
                ['b', {name: 'pic.JPG', url: 'http://cdn/upper.JPG', size: 1}], // upper-case extensions are fine too
                ['c', {name: 'pic.jpeg', url: 'http://cdn/pic.jpeg', size: 1}],
            ]);

            client.emit('messageCreate', incoming(g1, {attachments}));
            await flush();

            const urls = (controller.dispatch.mock.calls[0]![0] as any).attachedImages.map((a: any) => a.imageUrl);
            expect(urls).toEqual(['http://cdn/upper.JPG', 'http://cdn/pic.jpeg']);
        });

        it('passes the attachment size (discord.js `size`) to the controller so the size limit can work to the controller so the size limit can work', async () => {
            const g1 = fakeGuild('1');
            const controller = {
                dispatch: vi.fn(async (_msg: DiscordMessage) => new DiscordControllerResponse(null, null, false)),
            };
            const {client} = boot(controller, [g1]);

            client.emit('messageCreate', incoming(g1));
            await flush();

            expect((controller.dispatch.mock.calls[0]![0] as any).attachedImages[0].filesizeBytes).toBe(1000);
        });

        it('mirrors a synced application to the other servers with a vote button and keeps the origin untouched', async () => {
            const origin = fakeGuild('1');
            const other = fakeGuild('2');
            const noChannel = {id: '3', name: 'g3', channels: {cache: new Collection<string, any>()}};
            const response = new DiscordControllerResponse(null, makeMessage(), false);
            response.metadata.newParticipantCharacterName = 'Селанаар';
            response.metadata.newParticipantRealm = 'азурегос';
            response.metadata.imageUrl = 'https://i.imgur.com/abc.png';
            const controller = {dispatch: vi.fn(async (_msg: DiscordMessage) => response)};
            const {client} = boot(controller, [origin, other, noChannel]);

            client.emit('messageCreate', incoming(origin));
            await flush();

            expect(origin.channel.send).not.toHaveBeenCalled();
            expect(other.channel.send).toHaveBeenCalledTimes(1);
            const payload = other.channel.send.mock.calls[0]![0];
            const embed = payload.embeds[0].toJSON();
            expect(embed.description).toBe('Селанаар - Азурегос');
            expect(embed.image.url).toBe('https://i.imgur.com/abc.png');
            expect(embed.author.name).toBe('Nick');
            expect(payload.components[0].toJSON().components[0].custom_id).toBe('VOTE__Селанаар__азурегос');
        });

        it('also reposts to the origin server when the original message is removed', async () => {
            const origin = fakeGuild('1');
            const response = new DiscordControllerResponse(null, makeMessage(), true);
            response.metadata.imageUrl = 'https://i.imgur.com/abc.png';
            const {client} = boot({dispatch: vi.fn(async (_msg: DiscordMessage) => response)}, [origin]);

            client.emit('messageCreate', incoming(origin));
            await flush();

            expect(origin.channel.send).toHaveBeenCalledTimes(1);
        });

        it('deletes the original message after the message lifetime', async () => {
            vi.useFakeTimers({toFake: ['setTimeout']});
            const g1 = fakeGuild('1');
            const msg = incoming(g1);
            const {client} = boot(
                {dispatch: vi.fn(async (_msg: DiscordMessage) => new DiscordControllerResponse(null, null, true))},
                [g1],
            );

            client.emit('messageCreate', msg);
            await vi.advanceTimersByTimeAsync(0);
            expect(msg.delete).not.toHaveBeenCalled();

            await vi.advanceTimersByTimeAsync(10_000);
            expect(msg.delete).toHaveBeenCalledTimes(1);
        });

        it('posts a response message into the channel', async () => {
            const g1 = fakeGuild('1');
            const {client} = boot(
                {
                    dispatch: vi.fn(
                        async (_msg: DiscordMessage) =>
                            new DiscordControllerResponse('Размер слишком большой', null, true),
                    ),
                },
                [g1],
            );

            client.emit('messageCreate', incoming(g1));
            await flush();

            expect(g1.channel.send).toHaveBeenCalledWith('Размер слишком большой');
        });
    });

    describe('vote button', () => {
        function click(client: any, customId: string, reply = vi.fn()) {
            client.emit('interactionCreate', {
                isButton: () => true,
                customId,
                user: {id: '999', username: 'voter', createdAt: new Date('2020-01-01')},
                reply,
            });
            return reply;
        }

        it('turns a VOTE__ click into a vote request and replies privately', async () => {
            const controller = {
                handleVoteForParticipantRequest: vi.fn(
                    async (_r: VoteForParticipantRequest) =>
                        new DiscordControllerResponse('Ваш голос учтен!', null, true),
                ),
            };
            const {client} = boot(controller, []);

            const reply = click(client, 'VOTE__Селанаар__азурегос');
            await flush();

            const request = controller.handleVoteForParticipantRequest.mock.calls[0]![0];
            expect(request).toMatchObject({
                voterDiscordId: '999',
                characterName: 'Селанаар',
                characterRealm: 'азурегос',
                voterDiscordName: 'voter',
            });
            expect(reply).toHaveBeenCalledWith({content: 'Ваш голос учтен!', flags: MessageFlags.Ephemeral});
        });

        it('answers unknown buttons with an error', () => {
            const {client} = boot({}, []);
            const reply = click(client, 'SOMETHING_ELSE');
            expect(reply).toHaveBeenCalledWith({content: 'Ошибка', flags: MessageFlags.Ephemeral});
        });

        it('ignores interactions that are not buttons', () => {
            const controller = {handleVoteForParticipantRequest: vi.fn()};
            const {client} = boot(controller, []);
            client.emit('interactionCreate', {isButton: () => false});
            expect(controller.handleVoteForParticipantRequest).not.toHaveBeenCalled();
        });
    });
});
