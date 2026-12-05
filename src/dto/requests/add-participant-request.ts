export class AddParticipantRequest {
    constructor(
        readonly participantName: string,
        readonly participantRealm: string,
        readonly participantImageUrl: string,
        readonly participantDiscordUserId: string,
        readonly participantDiscordCreatedAt: Date,
    ) {}
}
