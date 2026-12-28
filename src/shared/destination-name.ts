// How a destination is compared: GitHub names are case-insensitive.
export function destinationName(owner: string, repo: string): string {
  return `${owner}/${repo}`.toLowerCase()
}
