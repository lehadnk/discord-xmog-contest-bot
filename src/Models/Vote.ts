export class Vote {
    constructor(
        readonly id: number | null,
        readonly voterDiscordId: string,
        readonly participantId: number,
        readonly voterDiscordName: string,
        /** When the voter's Discord account was created (anti-abuse signal, stored as epoch milliseconds). */
        readonly voterCreatedAt: Date,
    ) {}
}
