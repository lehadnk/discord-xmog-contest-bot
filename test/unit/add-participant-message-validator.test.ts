import {DiscordMessage} from "../../src/dto/discord-message";
import {AddParticipantMessageValidator} from "../../src/validators/add-participant-message-validator";
import {DiscordAttachment} from "../../src/dto/discord-attachment";

describe('Tests VoteForParticipantMessageValidator', () => {
    it('should validate correct message', () => {
        let msg = new DiscordMessage(
            '208939653426839552',
            '',
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            'Энмеркар - Азурегос',
            [new DiscordAttachment('http://google.com/123.jpg', 123)]
        );
        let result = AddParticipantMessageValidator.validate(msg);
        expect(result.isValid).to.be.true;
    });

    it('should invalidate empty message', () => {
        let msg = new DiscordMessage(
            '208939653426839552',
            '',
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            '',
            [new DiscordAttachment('http://google.com/123.jpg', 123)]
        );
        let result = AddParticipantMessageValidator.validate(msg);
        expect(result.isValid).to.be.false;
    });

    it('should invalidate message with no image', () => {
        let msg = new DiscordMessage(
            '208939653426839552',
            '',
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            'Энмеркар - Азурегос',
            []
        );
        let result = AddParticipantMessageValidator.validate(msg);
        expect(result.isValid).to.be.false;
    });

    it('should invalidate message with no character name', () => {
        let msg = new DiscordMessage(
            '208939653426839552',
            '',
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            ' - Азурегос',
            [new DiscordAttachment('http://google.com/123.jpg', 123)]
        );
        let result = AddParticipantMessageValidator.validate(msg);
        expect(result.isValid).to.be.false;
    });

    it('should invalidate message with no realm mane', () => {
        let msg = new DiscordMessage(
            '208939653426839552',
            '',
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            'Энмеркар - ',
            [new DiscordAttachment('http://google.com/123.jpg', 123)]
        );
        let result = AddParticipantMessageValidator.validate(msg);
        expect(result.isValid).to.be.false;
    });

    it('should invalidate malformed message', () => {
        let msg = new DiscordMessage(
            '208939653426839552',
            '',
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            'Энмеркар азурегосч',
            [new DiscordAttachment('http://google.com/123.jpg', 123)]
        );
        let result = AddParticipantMessageValidator.validate(msg);
        expect(result.isValid).to.be.false;
    });

    it('should validate message with pass description', () => {
        let msg = new DiscordMessage(
            '208939653426839552',
            '',
            'lehadnk',
            '512034124935426920',
            '120359014053436256',
            'Энмеркар - Азурегос\nMy description',
            [new DiscordAttachment('http://google.com/123.jpg', 123)]
        );
        let result = AddParticipantMessageValidator.validate(msg);
        expect(result.isValid).to.be.true;
    });
});
import {image} from "../helpers/factories";
import {makeMessage} from "../helpers/factories";

describe('AddParticipantMessageValidator: image rules', () => {
    const MB = 1024 * 1024;

    it('accepts an image of exactly 8 MB', () => {
        const r = AddParticipantMessageValidator.validate(makeMessage({message: 'Энмеркар - Азурегос', images: [image(8 * MB)]}));
        expect(r.isValid).toBe(true);
    });

    it('rejects an image above 8 MB', () => {
        const r = AddParticipantMessageValidator.validate(makeMessage({message: 'Энмеркар - Азурегос', images: [image(8 * MB + 1)]}));
        expect(r.isValid).toBe(false);
        expect(r.errorMessage).toContain('8');
    });

    it('rejects more than one image', () => {
        const r = AddParticipantMessageValidator.validate(makeMessage({message: 'Энмеркар - Азурегос', images: [image(), image()]}));
        expect(r.isValid).toBe(false);
    });

    it('extracts fields, keeping a multi-word realm', () => {
        const r = AddParticipantMessageValidator.validate(makeMessage({message: 'Энмеркар - Пиратская Бухта\nописание', images: [image(1, 'http://x/y.png')]}));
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
            expect(AddParticipantMessageValidator.validate(makeMessage({message: bad, images: [image()]})).isValid).toBe(false);
        }
    });

    it('rejects too short name and realm', () => {
        expect(AddParticipantMessageValidator.validate(makeMessage({message: 'Эн - Азурегос', images: [image()]})).isValid).toBe(false);
        expect(AddParticipantMessageValidator.validate(makeMessage({message: 'Энмеркар - Аз', images: [image()]})).isValid).toBe(false);
    });
});
