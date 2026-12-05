import {DiscordController} from '../../src/controllers/discord-controller';
import {ContestService} from '../../src/services/contest-service';
import {DbParticipantRepository} from '../../src/repositories/db-participant-repository';
import {DbVoteRepository} from '../../src/repositories/db-vote-repository';
import {ContestSettings} from '../../src/dto/contest-settings';
import {VoteForParticipantRequest} from '../../src/dto/requests/vote-for-participant-request';
import type {ImgurService} from '../../src/services/imgur-service';
import {createTestDb} from '../helpers/db';
import {image, makeMessage} from '../helpers/factories';

const ANNOUNCER = '111111111111111111';
const IMGUR_LINK = 'https://i.imgur.com/abc.png';

async function setup() {
    const {adapter} = await createTestDb();
    const now = Date.now();
    const service = new ContestService(
        new DbParticipantRepository(adapter),
        new DbVoteRepository(adapter),
        new ContestSettings(now - 10_000, now + 3_600_000, now - 5_000),
    );
    const imgur = {uploadImageToImgur: vi.fn(async (_url: string): Promise<string | null> => IMGUR_LINK)};
    const syncer = {name: 'sync-messages', run: vi.fn(async () => {})};
    const controller = new DiscordController({
        contestService: service,
        announcerIds: [ANNOUNCER],
        imgurService: imgur as unknown as ImgurService,
        syncCommand: syncer,
        maxImageSizeMb: 8,
    });
    return {controller, imgur, syncer, service};
}

describe('DiscordController', () => {
    describe('participant applications', () => {
        it('accepts a valid application, uploads the image to imgur and asks to sync the message', async () => {
            const {controller, imgur} = await setup();
            const msg = makeMessage({
                message: 'Селанаар - Пиратская Бухта',
                images: [image(123, 'http://cdn/123.jpg')],
            });

            const result = await controller.dispatch(msg);

            expect(imgur.uploadImageToImgur).toHaveBeenCalledWith('http://cdn/123.jpg');
            // the original is deleted and re-posted by the bot (with a vote button) to every server
            expect(result.removeOriginalMessage).toBe(true);
            expect(result.responseMessage).toBeNull();
            expect(result.syncMessageData).toBe(msg);
            expect(result.metadata.newParticipantCharacterName).toBe('Селанаар');
            expect(result.metadata.newParticipantRealm).toBe('пиратскаябухта');
            expect(result.metadata.imageUrl).toBe(IMGUR_LINK);
        });

        it('falls back to the discord url when imgur upload fails', async () => {
            const {controller, imgur} = await setup();
            imgur.uploadImageToImgur.mockResolvedValueOnce(null);

            const result = await controller.dispatch(
                makeMessage({message: 'Селанаар - Азурегос', images: [image(1, 'http://cdn/x.jpg')]}),
            );

            expect(result.metadata.imageUrl).toBe('http://cdn/x.jpg');
        });

        it('removes a malformed application and explains why', async () => {
            const {controller, imgur} = await setup();

            const result = await controller.dispatch(makeMessage({message: 'Нейшира', images: [image()]}));

            expect(result.removeOriginalMessage).toBe(true);
            expect(result.responseMessage).toEqual(expect.any(String));
            expect(result.syncMessageData).toBeNull();
            expect(imgur.uploadImageToImgur).not.toHaveBeenCalled();
        });

        it('rejects an oversized image before talking to imgur', async () => {
            const {controller, imgur} = await setup();

            const result = await controller.dispatch(
                makeMessage({message: 'Селанаар - Азурегос', images: [image(9 * 1024 * 1024)]}),
            );

            expect(result.removeOriginalMessage).toBe(true);
            expect(result.responseMessage).toContain('8');
            expect(imgur.uploadImageToImgur).not.toHaveBeenCalled();
        });

        it('rejects a second application from the same discord user', async () => {
            const {controller} = await setup();
            await controller.dispatch(makeMessage({message: 'Селанаар - Азурегос', images: [image()]}));

            const result = await controller.dispatch(makeMessage({message: 'Другой - Азурегос', images: [image()]}));

            expect(result.removeOriginalMessage).toBe(true);
            expect(result.syncMessageData).toBeNull();
            expect(result.responseMessage).toEqual(expect.any(String));
        });
    });

    describe('voting by message', () => {
        it('counts a valid vote', async () => {
            const {controller} = await setup();
            await controller.dispatch(makeMessage({message: 'Селанаар - Азурегос', images: [image()]}));

            const result = await controller.dispatch(
                makeMessage({authorId: '943949230493204932', message: '/vote Селанаар - Азурегос'}),
            );

            expect(result.responseMessage).toBe('Ваш голос учтен!');
            expect(result.removeOriginalMessage).toBe(true);
            expect(result.syncMessageData).toBeNull();
        });

        it('explains a malformed vote', async () => {
            const {controller} = await setup();

            const result = await controller.dispatch(makeMessage({message: '/vote Селанаар'}));

            expect(result.responseMessage).toBe('Пожалуйста, укажите имя и сервер персонажа через дефис');
            expect(result.removeOriginalMessage).toBe(true);
        });

        it('refuses to vote for a character that does not participate', async () => {
            const {controller} = await setup();

            const result = await controller.dispatch(makeMessage({message: '/vote Селанаар - Азурегос'}));

            expect(result.responseMessage).toContain('не участвует');
        });

        it('refuses a self vote', async () => {
            const {controller} = await setup();
            await controller.dispatch(makeMessage({message: 'Селанаар - Азурегос', images: [image()]}));

            const result = await controller.dispatch(makeMessage({message: '/vote Селанаар - Азурегос'}));

            expect(result.responseMessage).toBe('Вы не можете голосовать за себя');
        });
    });

    describe('voting by button', () => {
        it('handles a vote request and replies with the result text', async () => {
            const {controller} = await setup();
            await controller.dispatch(makeMessage({message: 'Селанаар - Азурегос', images: [image()]}));

            const request = new VoteForParticipantRequest(
                '999',
                'Селанаар',
                'азурегос',
                'voter',
                new Date('2020-01-01'),
            );
            const first = await controller.handleVoteForParticipantRequest(request);
            const second = await controller.handleVoteForParticipantRequest(request);

            expect(first.responseMessage).toBe('Ваш голос учтен!');
            expect(second.responseMessage).toBe('Вы уже голосовали за этого персонажа!');
        });

        it('replies with a generic error when the service blows up', async () => {
            const {imgur, syncer} = await setup();
            const broken = {handleVoteForParticipantRequest: () => Promise.reject(new Error('db down'))};
            const controller = new DiscordController({
                contestService: broken as unknown as ContestService,
                announcerIds: [],
                imgurService: imgur as unknown as ImgurService,
                syncCommand: syncer,
                maxImageSizeMb: 8,
            });

            const result = await controller.handleVoteForParticipantRequest(
                new VoteForParticipantRequest('1', 'a', 'b', 'c', new Date(0)),
            );

            expect(result.responseMessage).toContain('нехорошее');
        });
    });

    describe('announcers and spam', () => {
        it('passes an announcer message through to all servers without deleting the original', async () => {
            const {controller} = await setup();
            const msg = makeMessage({authorId: ANNOUNCER, message: 'Announce test', images: [image()]});

            const result = await controller.dispatch(msg);

            expect(result.removeOriginalMessage).toBe(false);
            expect(result.responseMessage).toBeNull();
            expect(result.syncMessageData).toBe(msg);
            expect(result.metadata.newParticipantCharacterName).toBeUndefined();
        });

        it('runs the sync command for an announcer and removes the command message', async () => {
            const {controller, syncer} = await setup();

            const result = await controller.dispatch(
                makeMessage({authorId: ANNOUNCER, channelId: 'chan-1', message: '!sync'}),
            );

            expect(syncer.run).toHaveBeenCalledWith([], 'chan-1');
            expect(result.removeOriginalMessage).toBe(true);
        });

        it('ignores !sync from a regular user', async () => {
            const {controller, syncer} = await setup();

            const result = await controller.dispatch(makeMessage({message: '!sync'}));

            expect(syncer.run).not.toHaveBeenCalled();
            expect(result.removeOriginalMessage).toBe(true);
            expect(result.responseMessage).toBeNull();
        });

        it('silently removes spam', async () => {
            const {controller} = await setup();

            const result = await controller.dispatch(makeMessage({message: 'привет всем'}));

            expect(result.removeOriginalMessage).toBe(true);
            expect(result.responseMessage).toBeNull();
            expect(result.syncMessageData).toBeNull();
        });

        it('requires announcer ids to be strings (numbers from a bad .env never match)', async () => {
            const {imgur, syncer, service} = await setup();
            const controller = new DiscordController({
                contestService: service,
                announcerIds: [Number(ANNOUNCER)] as unknown as string[],
                imgurService: imgur as unknown as ImgurService,
                syncCommand: syncer,
                maxImageSizeMb: 8,
            });

            const result = await controller.dispatch(
                makeMessage({authorId: ANNOUNCER, message: 'Announce test', images: [image()]}),
            );

            // treated as an ordinary (invalid) application, not as an announcement
            expect(result.removeOriginalMessage).toBe(true);
        });
    });
});
