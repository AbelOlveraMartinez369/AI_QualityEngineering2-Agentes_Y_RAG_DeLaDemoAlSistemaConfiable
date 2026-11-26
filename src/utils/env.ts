import fs from 'fs';
import dotenv from 'dotenv';
dotenv.config();
if (!process.env.DEEPSEEK_API_KEY) {
  const apiKeyFile = process.env.DEEPSEEK_API_KEY_FILE;
  if (!apiKeyFile) throw new Error('Falta DEEPSEEK_API_KEY o DEEPSEEK_API_KEY_FILE');
  const resolvedPath = apiKeyFile.replace(/^~/, process.env.HOME || '');
  process.env.DEEPSEEK_API_KEY = fs.readFileSync(resolvedPath, 'utf-8').trim();
}
