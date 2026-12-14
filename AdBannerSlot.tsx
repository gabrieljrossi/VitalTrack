export function AdBannerSlot() {
  return (
    <div
      aria-label="Área reservada para anúncio"
      className="flex h-[50px] w-full items-center justify-center border-t border-zinc-200/80 bg-zinc-100/95 px-4 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-900/95"
    >
      <div className="flex h-[36px] w-full max-w-[320px] items-center justify-center rounded-lg border border-dashed border-zinc-300/80 bg-white/60 text-[11px] font-medium text-zinc-400 dark:border-zinc-700/80 dark:bg-zinc-950/60 dark:text-zinc-500">
        Espaço reservado para anúncio · 320×50
      </div>
    </div>
  );
}
