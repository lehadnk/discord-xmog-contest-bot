import {createTestDb} from "../helpers/db";
import {Participant} from "../../src/models/participant";
import {DbParticipantRepository} from "../../src/repositories/db-participant-repository";

const {adapter} = await createTestDb();
let repository = new DbParticipantRepository(adapter);

describe('Test Participant Repository', () => {
    it('inserts participant to db', async () => {
        let result = await repository.addParticipant(
            new Participant(
                null,
                'Name',
                'Realm',
                'realm',
                '937535923984239949',
                'http://google.com/123.jpg')
        );

        expect(result).to.be.undefined;
    });

    it('gets existing participant from db', async () => {
        let result = await repository.getParticipant('Name', 'Realm');
        expect(result).to.be.deep.include({
            name: 'Name',
            realm: 'Realm',
            discordUserId: '937535923984239949',
            imageUrl: 'http://google.com/123.jpg'
        });
    });

    it('attempts to get non-existing participant from db', async () => {
        let result = await repository.getParticipant('AnotherName', 'Realm');
        expect(result).to.be.equal(null);
    });

    it('attempts to get participant using realm written in wrong case', async() => {
        let result = await repository.getParticipant('Name', 'realm');
        expect(result).to.be.deep.include({
            name: 'Name',
            realm: 'Realm',
            discordUserId: '937535923984239949',
            imageUrl: 'http://google.com/123.jpg'
        });
    });
});