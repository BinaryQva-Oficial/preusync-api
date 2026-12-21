/**
 * ============================================================================
 * Proyecto: PreuSync API
 * Archivo: storage.js
 * Versión: v2.0.0
 * Descripción: Utilidades para la gestión de archivos en Supabase Storage.
 *              Utiliza supabaseAdmin / serviceRole para subida bypass de RLS.
 * Autor: JiroxDEV
 * Licensed under the GNU Affero General Public License v3
 * ============================================================================
 */

import { supabase, supabaseAdmin } from '../config/supabase.js';

const log = (message, level = 'INFO', metadata = {}) => {
  const timestamp = new Date().toISOString();
  const metaStr = Object.keys(metadata).length ? ` | ${JSON.stringify(metadata)}` : '';
  console.log(`[${timestamp}] [Storage] [${level}] ${message}${metaStr}`);
};

const logError = (message, error, metadata = {}) => {
  log(`${message}: ${error ? error.message : 'Error desconocido'}`, 'ERROR', { ...metadata, stack: error?.stack });
};

const BUCKET_NAME = 'user-files';
const MAX_FILE_SIZE = 6 * 1024 * 1024; // Límite estricto de 6MB por archivo.

/**
 * Sube una imagen codificada en base64 al almacenamiento en la nube usando el cliente de servicio admin.
 */
export async function uploadImage(base64Data, mimeType, filePath, storageClient = null) {
  log(`📤 Iniciando subida de imagen a: ${filePath}`, 'INFO', { mimeType });

  const client = storageClient || supabaseAdmin || supabase;
  if (!client) {
    log('❌ Cliente de Supabase no inicializado', 'ERROR');
    throw new Error('Servicio de almacenamiento no disponible');
  }

  // 1. Verificación y creación automática del bucket si no existe.
  try {
    const { data: buckets, error: listError } = await client.storage.listBuckets();
    if (!listError && buckets) {
      const bucketExists = buckets.some(b => b.name === BUCKET_NAME);
      if (!bucketExists) {
        log(`⚠️ El bucket "${BUCKET_NAME}" no existe. Creándolo...`, 'WARN');
        await client.storage.createBucket(BUCKET_NAME, {
          public: true,
          fileSizeLimit: MAX_FILE_SIZE
        });
      }
    }
  } catch (bucketError) {
    log('ℹ️ Omitiendo verificación de bucket, continuando subida directa...');
  }

  // 2. Limpieza de cabeceras data:image/... de la cadena base64.
  if (!base64Data || typeof base64Data !== 'string') {
    throw new Error('Datos de imagen inválidos');
  }

  let cleanBase64 = base64Data;
  if (base64Data.includes(';base64,')) {
    cleanBase64 = base64Data.split(';base64,')[1];
  }

  // 3. Control de peso del archivo.
  const approximateSize = Buffer.from(cleanBase64, 'base64').length;
  if (approximateSize > MAX_FILE_SIZE) {
    log(`❌ Archivo demasiado pesado: ${approximateSize} bytes`, 'WARN');
    throw new Error(`El archivo supera el límite de ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
  }

  // 4. Conversión a Buffer binario para la subida.
  let buffer;
  try {
    buffer = Buffer.from(cleanBase64, 'base64');
  } catch (decodeError) {
    logError('❌ Fallo al decodificar base64', decodeError);
    throw new Error('Formato de datos corrupto');
  }

  // 5. Transferencia al Storage de Supabase.
  log(`📤 Transfiriendo archivo binario a ${BUCKET_NAME}/${filePath}`, 'INFO');
  const { data, error } = await client.storage
    .from(BUCKET_NAME)
    .upload(filePath, buffer, {
      contentType: mimeType || 'image/jpeg',
      cacheControl: '3600',
      upsert: true
    });

  if (error) {
    logError(`❌ Fallo en la subida física de ${filePath}`, error);
    throw new Error(`Error de transferencia: ${error.message}`);
  }

  log(`✅ Archivo subido exitosamente: ${filePath}`, 'INFO');

  // 6. Generación de la URL pública para visualización.
  const { data: urlData } = client.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  const publicUrl = urlData?.publicUrl || `${client.supabaseUrl}/storage/v1/object/public/${BUCKET_NAME}/${filePath}`;

  log(`✅ URL pública generada: ${publicUrl}`, 'INFO');
  return publicUrl;
}

export async function deleteImage(filePath, storageClient = null) {
  log(`🗑️ Eliminando imagen: ${filePath}`, 'INFO');

  if (!filePath) throw new Error('Ruta de archivo obligatoria');
  const client = storageClient || supabaseAdmin || supabase;

  const { error } = await client.storage
    .from(BUCKET_NAME)
    .remove([filePath]);

  if (error) {
    logError(`❌ Fallo al borrar imagen: ${filePath}`, error);
    throw new Error('No se pudo eliminar el archivo');
  }

  log(`✅ Imagen eliminada con éxito: ${filePath}`, 'INFO');
  return { success: true };
}
