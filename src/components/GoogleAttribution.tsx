export function GoogleAttribution({ className = '' }: { className?: string }) {
  return (
    <span
      className={`text-muted inline-flex items-center gap-1 text-[11px] font-medium ${className}`}
      aria-label="Data powered by Google"
    >
      <span>Powered by</span>
      <span className="font-bold tracking-tight">
        <span className="text-[#4285F4]">G</span>
        <span className="text-[#EA4335]">o</span>
        <span className="text-[#FBBC05]">o</span>
        <span className="text-[#4285F4]">g</span>
        <span className="text-[#34A853]">l</span>
        <span className="text-[#EA4335]">e</span>
      </span>
    </span>
  );
}
