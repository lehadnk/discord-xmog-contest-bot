import type {Command} from '../commands/command';
import {logger} from '../logger';

export class CommandService {
    private readonly commands: ReadonlyMap<string, Command>;

    constructor(commands: readonly Command[]) {
        this.commands = new Map(commands.map((command) => [command.name, command]));
    }

    get names(): string[] {
        return [...this.commands.keys()];
    }

    /** @returns false when there is no such command */
    async run(name: string, args: readonly string[]): Promise<boolean> {
        const command = this.commands.get(name);
        if (!command) {
            logger.error(`No such command: ${name}. Available: ${this.names.join(', ')}`);
            return false;
        }

        await command.run(args);
        return true;
    }
}
