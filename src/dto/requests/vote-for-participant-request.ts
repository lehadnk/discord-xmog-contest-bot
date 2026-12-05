export class VoteForParticipantRequest {
    constructor(
        readonly voterDiscordId: string,
        readonly characterName: string,
        readonly characterRealm: string,
        readonly voterDiscordName: string,
        readonly voterCreatedAt: Date,
    ) {}
}
