export interface Command {
  id: string;
  label: string;
  group: string;
  /** Extra words that find it, e.g. "tb" for Trial balance. */
  keywords?: string;
}

// How well one word of the query matches: lower is better, null is no match.
const rankWord = (command: Command, word: string): number | null => {
  const label = command.label.toLowerCase();
  if (label.startsWith(word)) return 0;
  if (label.split(/\s+/).some((part) => part.startsWith(word))) return 1;
  if (label.includes(word)) return 2;
  const extra = `${command.group} ${command.keywords ?? ""}`.toLowerCase();
  return extra.includes(word) ? 3 : null;
};

/**
 * The commands matching every word of the query, best first: the label starts with
 * it, then a word of the label does, then it is anywhere in the label, then only the
 * group or keywords match. Ties keep their order. An empty query returns them all.
 */
export const searchCommands = <T extends Command>(
  commands: T[],
  query: string,
): T[] => {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return commands;
  return commands
    .flatMap((command, index) => {
      let worst = 0;
      for (const word of words) {
        const rank = rankWord(command, word);
        if (rank === null) return [];
        worst = Math.max(worst, rank);
      }
      return [{ command, index, rank: worst }];
    })
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ command }) => command);
};
