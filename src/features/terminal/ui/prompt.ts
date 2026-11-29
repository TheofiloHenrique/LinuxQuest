export function formatPrompt(cwd: string, home = '/home/learner', user = 'learner'): string {
  const displayPath =
    cwd === home ? '~' : cwd.startsWith(`${home}/`) ? `~${cwd.slice(home.length)}` : cwd;
  return `${user}@linux-quest:${displayPath}$`;
}
