const COMMAND_SEPARATOR = /&&|\|\||[;|&\n()]/;
const HARMLESS_PREFIX = /^(?:(?:\w+=(?:"[^"]*"|'[^']*'|\S*)|env|time|exec|rtk|proxy|nice|timeout(?:\s+-\S+)*\s+\S+)\s+)+/;
const PACKAGE_RUNNER = /^(?:pnpm|npm|npx|yarn|bun|bunx|turbo)\s/;
const DIRECT_TOOL = /^(?:\S*\/)?(?:vitest|jest|playwright|tsc|eslint)(?:\s|$)|^(?:\S*\/)?next\s+build(?:\s|$)/;
const HEAVY_TASK = /(?:^|\s)(?:\S*\/)?(?:vitest|jest|playwright|tsc|eslint|typecheck|lint|build|test(?::[\w:-]+)?)(?=\s|$)/;
const NOT_HEAVY = /\s(?:--watch|--ui|show-report|--version|--help|install|add|remove|why)(?=\s|$)/;

export function isHeavyCommand(command: string) {
  return command.split(COMMAND_SEPARATOR).some((part) => isHeavyPart(part.trim().replace(HARMLESS_PREFIX, "")));
}

function isHeavyPart(part: string) {
  if (NOT_HEAVY.test(part)) return false;
  return DIRECT_TOOL.test(part) || (PACKAGE_RUNNER.test(part) && HEAVY_TASK.test(part));
}
