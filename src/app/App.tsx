export function App() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[var(--container-content)] flex-col justify-center gap-lg px-md py-xl md:px-lg">
      <section className="rounded-lg border border-border bg-surface p-md md:p-lg">
        <div className="mb-md flex items-center justify-between gap-sm">
          <span className="inline-flex items-center rounded-full bg-primary-container px-3 py-1 text-label-md text-on-primary-container">
            Linux Quest
          </span>
          <span className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-label-md text-on-accent">
            Setup v0
          </span>
        </div>

        <h1 className="text-[2rem] leading-[1.1] font-bold tracking-tight text-text md:text-display">
          Linux Quest
        </h1>
        <p className="mt-sm max-w-prose text-body-md text-text-muted md:text-body-lg">
          Ambiente inicial configurado com Vite, React, TypeScript, Tailwind CSS e fontes
          self-hosted.
        </p>

        <div
          aria-label="Exemplo de terminal"
          className="mt-lg rounded-md border border-border bg-terminal-bg p-3 font-mono text-terminal text-terminal-text"
        >
          <div className="mb-sm flex items-center gap-xs" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-border" />
            <span className="h-2.5 w-2.5 rounded-full bg-border" />
            <span className="h-2.5 w-2.5 rounded-full bg-border" />
          </div>
          <p>
            <span className="text-terminal-prompt">quest@linux:~$</span> pwd
          </p>
          <p>/home/quest</p>
        </div>
      </section>
    </main>
  );
}
