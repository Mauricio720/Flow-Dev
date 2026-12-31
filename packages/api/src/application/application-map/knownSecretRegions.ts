import type { Region } from "./maskRegions";
import { isSensitiveName } from "./sensitiveNames";

const PREFIXED_TOKEN = /(?<![A-Za-z0-9])(?<secret>(?:glpat|gldt|glrt|glcbt|GOCSPX|xapp|pypi|sntrys|sntryu|figd|dapi|xkeysib|lin_api|dop_v1|doo_v1|dckr_pat|npm|hf|shpat|shpss|shpca|whsec|vercel_blob_rw|r8|gsk|pplx|nvapi|sbp|rnd|re|(?:sk|rk)_(?:test|live|prod))[-_][A-Za-z0-9_-]{16,}|(?:ASIA|AKIA)[A-Z0-9]{16}|ya29\.[\w-]{16,}|SG\.[\w-]{16,}\.[\w-]{16,}|\d{8,10}:[A-Za-z0-9_-]{35}(?![\w-]))/dgu;
const JSON_WEB_TOKEN = /(?<![\w-])(?<secret>eyJ[\w-]{8,}\.[\w-]{2,}(?:\.[\w-]*){0,3})/dgu;
const WEBHOOK = /\b(?:hooks\.slack\.com\/(?:services|workflows|triggers)|discord(?:app)?\.com\/api\/webhooks|(?<![\w-])[\w-]{1,80}\.webhook\.office\.com)\/(?<secret>[^\s"'`<>)]+)/dgu;
const AUTHORIZATION_VALUE = /\bBearer[ +](?<secret>[\w.~+/=-]{8,})|\bBasic (?<secret2>(?=[A-Za-z+/]*[\d=])[\w+/-]{8,}={0,2})/dgu;
const URL_PASSWORD = /(?<![a-z\d+.-])[a-z][a-z\d+.-]{0,30}:\/\/[^\s/@:"'`<>]{0,200}:(?!\d+(?:[/?#]))(?<secret>(?!\$\{?\w+(?:\.\w+)*\}?@|\$\{[^}"'`]*\}@|%s@|<)[^\s"'`<>]{1,300})@/dgiu;
const URL_USER_TOKEN = /(?<![a-z\d+.-])https?:\/\/(?<secret>[\w.~-]{16,200})@/dgiu;
const PARAMETER = /(?<![\w-])(?:pwd|pass|accountkey|sharedaccesskey|sharedaccesssignature|sig|signature|x-amz-(?:signature|security-token|credential))=(?<secret>[^\s;&"'`,{}()$<>]{4,})/dgiu;
const SQL_PASSWORD = /\b(?:password|identified\s{1,5}(?:with\s{1,5}\S{1,40}\s{1,5})?by)\s{1,5}(?<secret>'[^'\n]{1,500}')/dgiu;
const USER_FLAG = /\s(?:-u|--user)[ =](?:["'])?[\w.@-]{1,80}:(?<secret>[^\s"'$][^\s"']{0,300})/dgu;
const NAMED_FLAG = /(?<![\w-])--?(?<name>[a-z][\w-]{0,60})[ \t]{1,5}(?<secret>[^\s"'`$<[|&;-][^\s"'`]{0,300})/dgiu;
const ENVIRONMENT_LINE = /^[ \t]{0,20}(?:ENV|ARG|setx?)[ \t]{1,5}(?<name>\w{1,120})[ \t]{1,5}(?<secret>[^\s$=][^\n]{0,500})/dgmiu;
const XML_VALUE = /<(?<name>[\w:.-]{1,80})(?:\s[^<>]{0,200})?>(?<secret>[^<>{}]{1,1000})<\//dgu;
const NAME_AND_VALUE = /(?<![\w-])["']?(?:name|key|id)["']?\s{0,5}[:=]\s{0,5}["']?(?<name>[\w.-]{1,120})["']?\s{0,5},?\s{0,40}(?<![\w])["']?(?:value|default|valor)["']?\s{0,5}[:=][ \t]{0,5}(?<secret>"[^"\n]{1,2000}"|'[^'\n]{1,2000}'|[^\s"'$<{][^\n]{0,2000})/dgiu;
const RANDOM_VALUE = /(?<![A-Za-z0-9])[A-Za-z0-9]{32,}(?![A-Za-z0-9])/gu;
const MIN_RANDOM_DIGITS = 3;
const FORMATS = [PREFIXED_TOKEN, JSON_WEB_TOKEN, WEBHOOK, AUTHORIZATION_VALUE, URL_PASSWORD, URL_USER_TOKEN, PARAMETER, SQL_PASSWORD, USER_FLAG];
const NAMED_FORMATS = [NAMED_FLAG, ENVIRONMENT_LINE, XML_VALUE, NAME_AND_VALUE];

export function knownSecretRegions(text: string) {
  return [...FORMATS.flatMap((format) => formatRegions(text, format)), ...randomRegions(text)];
}

export function namedSecretRegions(text: string) {
  return NAMED_FORMATS.flatMap((format) => formatRegions(text, format, isSensitiveName));
}

function formatRegions(text: string, format: RegExp, accepts?: (name: string) => boolean) {
  const regions: Region[] = [];
  for (const match of text.matchAll(format)) {
    const span = match.indices?.groups?.secret ?? match.indices?.groups?.secret2;
    if (span && (!accepts || accepts(match.groups?.name ?? ""))) regions.push({ start: span[0], end: span[1] });
  }
  return regions;
}

function randomRegions(text: string) {
  return [...text.matchAll(RANDOM_VALUE)].filter(([value]) => looksRandom(value)).map((match) => ({ start: match.index, end: match.index + match[0].length }));
}

function looksRandom(value: string) {
  return /[a-z]/u.test(value) && /[A-Z]/u.test(value) && (value.match(/\d/gu)?.length ?? 0) >= MIN_RANDOM_DIGITS;
}
