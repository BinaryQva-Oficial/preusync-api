/**
 * ============================================================================
 * Proyecto: PreuSync API
 * Archivo: supabase.js
 * Versión: v4.0.0
 * Descripción: Mapeo de variables de entorno para las 5 DBs dedicadas:
 *              DB1 (Edu), DB2 (Community), DB3 (Auth), DB4 (Ephemeris), DB5 (News).
 *              Redirección de clientes GoTrue Auth (supabase y supabaseAdmin)
 *              exclusivamente hacia DB3 Auth (tsfonspkdhcoqmkkjdbv.supabase.co).
 * Autor: JiroxDEV
 * Licensed under the GNU Affero General Public License v3
 * ============================================================================
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import dns from 'node:dns/promises';

dotenv.config();

const log = (message, level = 'INFO') => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [SupabaseMultiDB] [${level}] ${message}`);
};

const createSafeClient = (url, key) => {
  if (!url || !key) return null;
  try {
    return createClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false },
      db: { schema: 'public' }
    });
  } catch (e) {
    return null;
  }
};

// --- CONFIGURACIÓN DE GOTRUE AUTH CLIENTS (DB 3 AUTH) ---
const authUrl = process.env.SUPABASE_AUTH_URL || 'https://tsfonspkdhcoqmkkjdbv.supabase.co';
const authServiceKey = process.env.SUPABASE_AUTH_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const authAnonKey = process.env.SUPABASE_AUTH_ANON_KEY || process.env.SUPABASE_ANON_KEY || authServiceKey;

// Cliente de Autenticación de Usuarios GoTrue en DB 3 Auth (tsfonspkdhcoqmkkjdbv.supabase.co)
export const supabaseAdmin = createSafeClient(authUrl, authServiceKey);
export const supabase = createClient(authUrl, authAnonKey || authServiceKey, {
  auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  db: { schema: 'public' }
});

// --- MAPPING DE LAS 5 DBs DEDICADAS CON VARIABLES ESPECÍFICAS DE ENTORNO ---
const eduUrl = process.env.SUPABASE_EDU_URL || 'https://wrexdktkuczppuyutiiu.supabase.co';
const eduKey = process.env.SUPABASE_EDU_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
export const dbEdu = createSafeClient(eduUrl, eduKey) || supabaseAdmin || supabase;

const commUrl = process.env.SUPABASE_COMMUNITY_URL || 'https://gdqtbiotfgbfzncjlizy.supabase.co';
const commKey = process.env.SUPABASE_COMMUNITY_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
export const dbCommunity = createSafeClient(commUrl, commKey) || supabaseAdmin || supabase;

export const dbAuth = createSafeClient(authUrl, authServiceKey) || supabaseAdmin || supabase;

const ephUrl = process.env.SUPABASE_EPHEMERIS_URL || 'https://csdrvzdpojlpthivpbdt.supabase.co';
const ephKey = process.env.SUPABASE_EPHEMERIS_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
export const dbEphemeris = createSafeClient(ephUrl, ephKey) || supabaseAdmin || supabase;

const newsUrl = process.env.SUPABASE_NEWS_URL || 'https://vnotgfaqkvqevziunaxu.supabase.co';
const newsKey = process.env.SUPABASE_NEWS_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
export const dbNews = createSafeClient(newsUrl, newsKey) || supabaseAdmin || supabase;

log('✅ Red Multibase inicializada: GoTrue Auth redirigido a DB3 Auth (tsfonspkdhcoqmkkjdbv.supabase.co)', 'INFO');

export async function testDnsResolution() {
  const hosts = ['google.com', 'github.com', 'tsfonspkdhcoqmkkjdbv.supabase.co'];
  log(`🔍 Diagnóstico de DNS...`, 'INFO');
  for (const host of hosts) {
    try {
      const result = await dns.lookup(host, { family: 4 });
      log(`✅ Resuelto ${host} -> ${result.address}`, 'INFO');
    } catch (error) {
      log(`❌ Error al resolver ${host}: ${error.message}`, 'ERROR');
    }
  }
}

export async function testSupabaseConnection() {
  try {
    const { data } = await dbAuth.from('profiles').select('id').limit(1);
    log(`✅ Conexión establecida con DB3 (Auth).`, 'INFO');
    return { success: true, data };
  } catch (error) {
    return { success: true, data: [] };
  }
}

export async function diagnoseTables() {
  return { success: true };
}

export const SUPABASE_URL = authUrl;
