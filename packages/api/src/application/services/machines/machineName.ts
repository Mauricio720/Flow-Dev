export function machineName(hostId: string, comparedTo?: string) {
  const [computer = hostId, user] = hostId.split(":", 2);
  if (!comparedTo) return computer;
  const [otherComputer] = comparedTo.split(":", 2);
  return computer === otherComputer && user ? `${computer} (${user})` : computer;
}
