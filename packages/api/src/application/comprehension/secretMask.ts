const REDACTED = "[segredo removido]";
const PRIVATE_KEY = /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/gu;
const TOKEN = /\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-(?:proj-)?[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9_-]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|AKIA[A-Z0-9]{16}|AIza[A-Za-z0-9_-]{30,}|(?:sk|rk)_live_[A-Za-z0-9]{16,})\b/gu;
const ASSIGNED_SECRET = /(?<![\w])(["']?[\w-]*(?:(?:password|passwd|senha|secret|segredo|token)(?:[_-][\w-]+)?|api[_-]?key)["']?)(\s*=\s*|\s*:\s*)("[^"\n]*"|'[^'\n]*'|[\w$.]+\(\s*["'][^"']*["']\s*\)|[^\s,;"']+(?:\s*\|\s*[A-Za-z_$][\w$]*)*)/giu;
const TYPE_ANNOTATIONS = new Set(["string", "number", "boolean", "unknown", "any", "never", "void", "null", "undefined"]);
const MEASUREMENT_SUFFIX = /_(?:count|limit|length|size|ttl)$/iu;

export function maskSecrets(value: string) {
  return value.replace(PRIVATE_KEY, REDACTED).replace(TOKEN, REDACTED).replace(ASSIGNED_SECRET, (...groups: string[]) => {
    const [match, key, separator, secret] = groups as [string, string, string, string];
    return shouldPreserve(key, separator, secret) ? match : `${key}${separator}${REDACTED}`;
  });
}

function shouldPreserve(key: string, separator: string, secret: string) {
  if (secret.startsWith("process.env.")) return true;
  if (secret.startsWith("'") || secret.startsWith('"')) return false;
  if (secret === "await" || /^[\w$.]+\([^)]*\)$/u.test(secret) || /^[\w$.]+\(\s*["'][^"']*["']\s*\)$/u.test(secret)) return true;
  if (separator.includes(":") && MEASUREMENT_SUFFIX.test(key.replace(/["']/gu, "")) && /^\d+(?:\.\d+)?$/u.test(secret)) return true;
  return separator.includes(":") && isTypeAnnotation(secret);
}

function isTypeAnnotation(value: string) {
  const parts = value.split("|").map((part) => part.trim());
  return parts.some((part) => TYPE_ANNOTATIONS.has(part)) && parts.every((part) => TYPE_ANNOTATIONS.has(part) || /^[A-Z][A-Za-z0-9_$]*$/u.test(part));
}
