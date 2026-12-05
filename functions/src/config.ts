import { defineSecret, defineString } from 'firebase-functions/params';

/** Madrid: cerca de las clientas y dentro de la UE (RGPD). */
export const REGION = 'europe-southwest1';

/** Clave privada de la API de SumUp. Solo en Secret Manager (nunca en el repositorio). */
export const SUMUP_API_KEY = defineSecret('SUMUP_API_KEY');
export const SUMUP_MERCHANT_CODE = defineString('SUMUP_MERCHANT_CODE', { default: '' });
export const SUMUP_URL_AVISO = defineString('SUMUP_URL_AVISO', { default: '' });
export const WEB_URL = defineString('WEB_URL', { default: 'https://mbmakeupandbeauty-737b2.web.app' });

/** Señal por defecto si la administración no ha guardado otra en ajustes/negocio (decisión 0004). */
export const SENAL_POR_DEFECTO = 10;
