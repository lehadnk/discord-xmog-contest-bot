// Side-effect module: import it first in every entry point. Loads ./.env (the project root, which is the working
// directory for npm scripts and in the container) without overriding variables that are already set.
import {config} from 'dotenv';

config({quiet: true});
