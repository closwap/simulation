export function Disclaimer({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[10px] leading-relaxed text-dim ${className}`}>
      Simulation pédagogique simplifiée, à but expérimental. Les valeurs et les effets visuels
      illustrent un modèle de démonstration : ce ne sont ni des prédictions médicales ni un outil de
      diagnostic.
    </p>
  );
}
