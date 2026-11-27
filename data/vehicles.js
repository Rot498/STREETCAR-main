/**
 * Lista inicial de segurança para o primeiro render do catálogo.
 * Os veículos oficiais são carregados da API Java ao iniciar o aplicativo.
 * Mantemos a lista vazia para nunca permitir que IDs locais fictícios sejam
 * enviados ao backend como se fossem veículos persistidos no H2.
 */
export const INITIAL_VEHICLES = [];
