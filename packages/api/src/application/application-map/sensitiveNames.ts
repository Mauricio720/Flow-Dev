const SECRET_WORDS = new Set(["password", "passwd", "passphrase", "passcode", "senha", "secret", "segredo", "token", "credential", "credencial", "credenciais", "jwt", "apikey"]);
const SECRET_ENDINGS = /(?:password|passwd|passphrase|senha|secret|segredo|token|credentials?|(?:api|private|access|secret|encryption|signing|signature|master|auth|account|shared|client|session|service|license|webhook)key|connectionstring|privatekeypem)s?$/u;
const LAST_WORDS = new Set(["pass", "pwd", "auth", "authorization", "salt", "pepper", "dsn", "psk", "cookie"]);
const NEUTRAL_ENDINGS = new Set(["count", "limit", "length", "size", "ttl", "type", "name", "field", "label", "placeholder", "title", "error", "message", "policy", "provider", "endpoint", "url", "uri", "path", "route", "page", "schema", "expiry", "expires", "at", "generation", "status", "state", "kind"]);
const COUNTED_NAME = /tokens$/iu;
const NUMBER = /^\d+(?:[._]\d+)*$/u;

function nameWords(name: string) {
  return name.replace(/([a-z\d])([A-Z])/gu, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/gu, "$1 $2").toLowerCase().split(/[^a-z]+/u).filter(Boolean);
}

export function isSensitiveName(name: string) {
  const words = nameWords(name);
  const last = words.at(-1);
  if (!last || NEUTRAL_ENDINGS.has(last)) return false;
  if (LAST_WORDS.has(last) || SECRET_ENDINGS.test(words.join(""))) return true;
  return words.some((word) => SECRET_WORDS.has(word));
}

export function isCounter(name: string, value: string) {
  return COUNTED_NAME.test(name) && NUMBER.test(value);
}
