/**
 * Cliente Supabase do 12 Notas (F7A — Nuvem e contas).
 *
 * O cliente é criado com a URL e a chave de publicação de `import.meta.env`
 * (preenchidos em `.env.local`), de preferência com o formato
 * `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`.
 *
 * Não são feitos requisições durante importação — apenas `createClient`.
 */

import { createClient } from "@supabase/supabase-js";

let client = null;

/**
 * `true` quando as credenciais estão configuradas (tanto URL quanto chave
 * de publicação).
 *
 * @returns {boolean}
 */
export function hasSupabaseConfig() {
  return Boolean(
    import.meta.env.VITE_SUPABASE_URL &&
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  );
}

/**
 * Devolve o cliente (memoizado). O cliente só conecta ao usar a API — nada
 * acontece aqui.
 *
 * @returns {ReturnType<typeof createClient>}
 */
export function supabaseClient() {
  client ??= createClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  );
  return client;
}
