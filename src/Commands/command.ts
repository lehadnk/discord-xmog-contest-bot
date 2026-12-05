export interface Command {
    readonly name: string;

    /** @param channelId limit the command to this channel (null/undefined: every server) */
    run(args: readonly string[], channelId?: string | null): Promise<void>;
}
