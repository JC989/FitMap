import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Resolve server/.env relative to this file, so it loads no matter where node is started from
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
