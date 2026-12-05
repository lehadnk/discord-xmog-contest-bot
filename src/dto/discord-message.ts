import type {DiscordAttachment} from './discord-attachment';

export class DiscordMessage {
    constructor(
        readonly authorId: string,
        readonly authorCreatedAt: Date,
        readonly authorName: string,
        readonly serverId: string,
        readonly channelId: string,
        readonly message: string,
        readonly attachedImages: readonly DiscordAttachment[],
    ) {}
}
