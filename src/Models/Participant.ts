export class Participant {
    constructor(
        readonly id: number | null,
        readonly name: string,
        readonly realm: string,
        readonly realmNormalized: string,
        readonly discordUserId: string,
        readonly imageUrl: string,
    ) {}
}
