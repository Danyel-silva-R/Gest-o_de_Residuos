/**
 * Carrega o `.env` ANTES de qualquer outro modulo (o `env` valida na importacao).
 * Este e o unico arquivo que chama `dotenv`.
 */
import { config } from 'dotenv';

config({ quiet: true });
