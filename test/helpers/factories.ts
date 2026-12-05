import {DiscordMessage} from "../../src/dto/discord-message";
import {DiscordAttachment} from "../../src/dto/discord-attachment";

export function makeMessage(over: Partial<{
    authorId: string; authorCreatedAt: string; authorName: string; serverId: string;
    channelId: string; message: string; images: DiscordAttachment[];
}> = {}): DiscordMessage {
    return new DiscordMessage(
        over.authorId ?? '208939653426839552',
        over.authorCreatedAt ?? '',
        over.authorName ?? 'lehadnk',
        over.serverId ?? '512034124935426920',
        over.channelId ?? '120359014053436256',
        over.message ?? '',
        over.images ?? [],
    );
}

export function image(sizeBytes: number = 123, url: string = 'http://example.com/123.jpg') {
    return new DiscordAttachment(url, sizeBytes);
}
