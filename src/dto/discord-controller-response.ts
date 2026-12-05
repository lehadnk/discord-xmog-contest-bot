import type {DiscordMessage} from './discord-message';
import {DiscordControllerResponseMetadata} from './discord-controller-response-metadata';

export class DiscordControllerResponse {
    readonly metadata = new DiscordControllerResponseMetadata();

    constructor(
        /** Text to post into the channel (it disappears after a while), or null for silence. */
        readonly responseMessage: string | null = null,
        /** Message to mirror to the other servers, or null. */
        readonly syncMessageData: DiscordMessage | null = null,
        readonly removeOriginalMessage = true,
    ) {}
}
