import './dotenv.js'
import { pool } from './database.js'
import fs from 'fs/promises'
import path from 'path'
import {fileURLToPath} from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataModelDir = path.resolve(__dirname, '../../data-model')

const runSQLFile = async (fileName) => {
    const sql = await fs.readFile(path.join(dataModelDir, fileName), 'utf8')
    await pool.query(sql)
    console.log(`Executed SQL file: ${fileName}`)
}

const reset = async () => {
    try {
        await runSQLFile('fitmap_schema.sql') // Drops and recreates all tables
        await runSQLFile('fitmap_seed.sql') // Inserts seed data into the tables
    } catch (error) {
        console.error('Error resetting the database:', error.message)
        process.exitCode = 1
    } finally {
        await pool.end() // Close the database connection
    }
}

reset()


