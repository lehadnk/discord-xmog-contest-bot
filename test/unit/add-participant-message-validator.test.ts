import {DiscordMessage} from '../../src/dto/discord-message';
import {validateAddParticipantMessage} from '../../src/validators/add-participant-message-validator';
import {DiscordAttachment} from '../../src/dto/discord-attachment';

const validate = (msg: DiscordMessage) => validateAddParticipantMessage(msg, 8);

describe('Tests VoteForParticipantMessageValidator', () => {
    it('should validate correct message', () => {
        const msg = new DiscordMessage(
            '208939653426839552',
            new Date('2020-01-01'),
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            'Энмеркар - Азурегос',
            [new DiscordAttachment('http://google.com/123.jpg', 123)],
        );
        const result = validate(msg);
        expect(result.isValid).toBe(true);
    });

    it('should invalidate empty message', () => {
        const msg = new DiscordMessage(
            '208939653426839552',
            new Date('2020-01-01'),
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            '',
            [new DiscordAttachment('http://google.com/123.jpg', 123)],
        );
        const result = validate(msg);
        expect(result.isValid).toBe(false);
    });

    it('should invalidate message with no image', () => {
        const msg = new DiscordMessage(
            '208939653426839552',
            new Date('2020-01-01'),
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            'Энмеркар - Азурегос',
            [],
        );
        const result = validate(msg);
        expect(result.isValid).toBe(false);
    });

    it('should invalidate message with no character name', () => {
        const msg = new DiscordMessage(
            '208939653426839552',
            new Date('2020-01-01'),
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            ' - Азурегос',
            [new DiscordAttachment('http://google.com/123.jpg', 123)],
        );
        const result = validate(msg);
        expect(result.isValid).toBe(false);
    });

    it('should invalidate message with no realm mane', () => {
        const msg = new DiscordMessage(
            '208939653426839552',
            new Date('2020-01-01'),
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            'Энмеркар - ',
            [new DiscordAttachment('http://google.com/123.jpg', 123)],
        );
        const result = validate(msg);
        expect(result.isValid).toBe(false);
    });

    it('should invalidate malformed message', () => {
        const msg = new DiscordMessage(
            '208939653426839552',
            new Date('2020-01-01'),
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            'Энмеркар азурегосч',
            [new DiscordAttachment('http://google.com/123.jpg', 123)],
        );
        const result = validate(msg);
        expect(result.isValid).toBe(false);
    });

    it('should validate message with pass description', () => {
        const msg = new DiscordMessage(
            '208939653426839552',
            new Date('2020-01-01'),
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            'Энмеркар - Азурегос\nMy description',
            [new DiscordAttachment('http://google.com/123.jpg', 123)],
        );
        const result = validate(msg);
        expect(result.isValid).toBe(true);
    });
});
import {image} from '../helpers/factories';
import {makeMessage} from '../helpers/factories';

describe('AddParticipantMessageValidator: image rules', () => {
    const MB = 1024 * 1024;

    it('accepts an image of exactly 8 MB', () => {
        const r = validate(makeMessage({message: 'Энмеркар - Азурегос', images: [image(8 * MB)]}));
        expect(r.isValid).toBe(true);
    });

    it('rejects an image above 8 MB', () => {
        const r = validate(makeMessage({message: 'Энмеркар - Азурегос', images: [image(8 * MB + 1)]}));
        expect(r.isValid).toBe(false);
        expect(r.errorMessage).toContain('8');
    });

    it('rejects more than one image', () => {
        const r = validate(makeMessage({message: 'Энмеркар - Азурегос', images: [image(), image()]}));
        expect(r.isValid).toBe(false);
    });

    it('extracts fields, keeping a multi-word realm', () => {
        const r = validate(
            makeMessage({message: 'Энмеркар - Пиратская Бухта\nописание', images: [image(1, 'http://x/y.png')]}),
        );
        expect(r.isValid).toBe(true);
        expect(r.fields).toEqual({
            characterName: 'Энмеркар',
            characterRealm: 'Пиратская Бухта',
            embedImageUrl: 'http://x/y.png',
            authorDiscordId: '208939653426839552',
        });
    });

    it('rejects names with spaces or forbidden symbols', () => {
        for (const bad of ['Эн меркар - Азурегос', 'Эн_меркар - Азурегос', 'Энмеркар - Азу?регос']) {
            expect(validate(makeMessage({message: bad, images: [image()]})).isValid).toBe(false);
        }
    });

    it('rejects too short name and realm', () => {
        expect(validate(makeMessage({message: 'Эн - Азурегос', images: [image()]})).isValid).toBe(false);
        expect(validate(makeMessage({message: 'Энмеркар - Аз', images: [image()]})).isValid).toBe(false);
    });
});
