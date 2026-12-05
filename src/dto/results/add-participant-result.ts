export class AddParticipantResult {
    newParticipantCharacterName?: string;
    newParticipantRealm?: string;

    constructor(
        readonly isSuccess: boolean,
        readonly messageResponse?: string,
    ) {}
}
