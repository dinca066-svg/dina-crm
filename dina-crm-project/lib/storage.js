// lib/storage.js — Simple JSON storage using Vercel's /tmp for personal use
// For production, replace with Supabase or Vercel KV
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

const DATA_DIR = '/tmp';

export function getData(key) {
  const path = join(DATA_DIR, `crm-${key}.json`);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf-8'));
  } catch { return null; }
}

export function setData(key, data) {
  const path = join(DATA_DIR, `crm-${key}.json`);
  writeFileSync(path, JSON.stringify(data));
}
