import {validateVoteForParticipantMessage} from '../../src/validators/vote-for-participant-message-validator';
import {DiscordMessage} from '../../src/dto/discord-message';
import {DiscordAttachment} from '../../src/dto/discord-attachment';

describe('Tests VoteForParticipantMessageValidator', () => {
    it('should validate correct message', () => {
        const msg = new DiscordMessage(
            '208939653426839552',
            new Date('2020-01-01'),
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            '/vote Селанаар - Азурегос',
            [new DiscordAttachment('http://google.com/123.jpg', 123)],
        );
        const result = validateVoteForParticipantMessage(msg);
        expect(result.isValid).toBe(true);
    });

    it('should invalidate message with no /vote tag', () => {
        const msg = new DiscordMessage(
            '208939653426839552',
            new Date('2020-01-01'),
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            'Селанаар - Азурегос',
            [],
        );
        const result = validateVoteForParticipantMessage(msg);
        expect(result.isValid).toBe(false);
    });

    it('should invalidate message with no name', () => {
        const msg = new DiscordMessage(
            '208939653426839552',
            new Date('2020-01-01'),
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            '/vote - Азурегос',
            [],
        );
        const result = validateVoteForParticipantMessage(msg);
        expect(result.isValid).toBe(false);
    });

    it('should invalidate message with no realm', () => {
        const msg = new DiscordMessage(
            '208939653426839552',
            new Date('2020-01-01'),
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            '/vote Селанаар - ',
            [],
        );
        const result = validateVoteForParticipantMessage(msg);
        expect(result.isValid).toBe(false);
    });

    it('should invalidate message with incorrect character name', () => {
        const msg = new DiscordMessage(
            '208939653426839552',
            new Date('2020-01-01'),
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            '/vote Эн - Азурегос',
            [],
        );
        const result = validateVoteForParticipantMessage(msg);
        expect(result.isValid).toBe(false);
    });

    it('should invalidate message with incorrect realm name', () => {
        const msg = new DiscordMessage(
            '208939653426839552',
            new Date('2020-01-01'),
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            '/vote Энмеркар - Азу',
            [],
        );
        const result = validateVoteForParticipantMessage(msg);
        expect(result.isValid).toBe(false);
    });
});
