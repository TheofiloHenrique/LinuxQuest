export interface CuratedManPage {
  name: string;
  synopsis: string;
  description: string;
  examples: string[];
  sourceTitle: string;
  sourceUrl: string;
}

export const CURATED_MAN_PAGES: Record<string, CuratedManPage> = {
  pwd: {
    name: 'pwd - print name of current/working directory',
    synopsis: 'pwd',
    description: 'Print the full filename of the current working directory.',
    examples: ['pwd'],
    sourceTitle: 'GNU Coreutils manual — pwd invocation',
    sourceUrl: 'https://www.gnu.org/software/coreutils/manual/html_node/pwd-invocation.html',
  },
  ls: {
    name: 'ls - list directory contents',
    synopsis: 'ls [FILE]...',
    description:
      'List information about the FILEs (the current directory by default). Hidden entries starting with "." are omitted by default.',
    examples: ['ls', 'ls Documents', 'ls /etc'],
    sourceTitle: 'GNU Coreutils manual — ls invocation',
    sourceUrl: 'https://www.gnu.org/software/coreutils/manual/html_node/ls-invocation.html',
  },
  cd: {
    name: 'cd - change the shell working directory',
    synopsis: 'cd [DIR]',
    description:
      'Change the current directory to DIR. The default DIR is the value of the HOME shell variable.',
    examples: ['cd Documents', 'cd ..', 'cd ~'],
    sourceTitle: 'GNU Bash Reference Manual — Bourne Shell Builtins',
    sourceUrl: 'https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html',
  },
  cat: {
    name: 'cat - concatenate files and print on the standard output',
    synopsis: 'cat [FILE]...',
    description:
      'Concatenate FILE(s) to standard output. With no FILE, or when FILE is -, read standard input.',
    examples: ['cat notes.txt', 'cat Documents/welcome.txt'],
    sourceTitle: 'GNU Coreutils manual — cat invocation',
    sourceUrl: 'https://www.gnu.org/software/coreutils/manual/html_node/cat-invocation.html',
  },
  mkdir: {
    name: 'mkdir - make directories',
    synopsis: 'mkdir DIRECTORY...',
    description: 'Create the DIRECTORY(ies), if they do not already exist.',
    examples: ['mkdir projects', 'mkdir notes archive'],
    sourceTitle: 'GNU Coreutils manual — mkdir invocation',
    sourceUrl: 'https://www.gnu.org/software/coreutils/manual/html_node/mkdir-invocation.html',
  },
  touch: {
    name: 'touch - change file timestamps',
    synopsis: 'touch FILE...',
    description:
      'Update the modification time of each FILE. A FILE argument that does not exist is created empty.',
    examples: ['touch todo.txt', 'touch a.txt b.txt'],
    sourceTitle: 'GNU Coreutils manual — touch invocation',
    sourceUrl: 'https://www.gnu.org/software/coreutils/manual/html_node/touch-invocation.html',
  },
  cp: {
    name: 'cp - copy files and directories',
    synopsis: 'cp SOURCE DEST',
    description: 'Copy SOURCE to DEST, or multiple SOURCE(s) to DIRECTORY.',
    examples: ['cp notes.txt notes-backup.txt', 'cp notes.txt Documents'],
    sourceTitle: 'GNU Coreutils manual — cp invocation',
    sourceUrl: 'https://www.gnu.org/software/coreutils/manual/html_node/cp-invocation.html',
  },
  mv: {
    name: 'mv - move (rename) files',
    synopsis: 'mv SOURCE DEST',
    description: 'Rename SOURCE to DEST, or move SOURCE(s) to DIRECTORY.',
    examples: ['mv notes.txt readme.txt', 'mv readme.txt Documents'],
    sourceTitle: 'GNU Coreutils manual — mv invocation',
    sourceUrl: 'https://www.gnu.org/software/coreutils/manual/html_node/mv-invocation.html',
  },
  rm: {
    name: 'rm - remove files or directories',
    synopsis: 'rm FILE...',
    description: 'Remove (unlink) the FILE(s). By default, rm does not remove directories.',
    examples: ['rm old.txt'],
    sourceTitle: 'GNU Coreutils manual — rm invocation',
    sourceUrl: 'https://www.gnu.org/software/coreutils/manual/html_node/rm-invocation.html',
  },
  echo: {
    name: 'echo - display a line of text',
    synopsis: 'echo [STRING]...',
    description:
      'Echo the STRING(s) to standard output, separated by spaces and followed by a newline.',
    examples: ['echo hello world', 'echo $HOME'],
    sourceTitle: 'GNU Coreutils manual — echo invocation',
    sourceUrl: 'https://www.gnu.org/software/coreutils/manual/html_node/echo-invocation.html',
  },
  man: {
    name: 'man - an interface to the system reference manuals',
    synopsis: 'man PAGE',
    description:
      'Display curated reference manual pages for Linux Quest simulated commands, citing official documentation.',
    examples: ['man ls', 'man mkdir'],
    sourceTitle: 'Linux man-pages — man(1)',
    sourceUrl: 'https://man7.org/linux/man-pages/man1/man.1.html',
  },
};
