/**
 * An agar plate with 100 colonies, some of them violet: "55 in every 100".
 * Colonies are laid out in a sunflower spiral (each one turned by the golden
 * angle), which fills a circle evenly. Resistant ones are spread with a fixed
 * step rather than at random, so every build and every visit shows the same plate.
 */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export function Plate({ resistant, label }: { resistant: number; label: string }) {
  const violet = new Set(Array.from({ length: resistant }, (_, i) => (i * 37 + 5) % 100));
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label={label} className="w-full">
      <circle cx="200" cy="200" r="196" fill="var(--surface)" stroke="var(--line)" strokeWidth="2" />
      <circle cx="200" cy="200" r="182" fill="none" stroke="var(--line)" strokeWidth="1.5" />
      {Array.from({ length: 100 }, (_, i) => {
        const radius = 16.6 * Math.sqrt(i + 0.5);
        const angle = i * GOLDEN_ANGLE;
        const isResistant = violet.has(i);
        return (
          <circle
            key={i}
            className="colony"
            style={{ animationDelay: `${i * 7}ms` }}
            // Rounded so the server's and the browser's HTML match exactly.
            cx={(200 + radius * Math.cos(angle)).toFixed(1)}
            cy={(200 + radius * Math.sin(angle)).toFixed(1)}
            r={isResistant ? 10 : 8.5}
            fill={isResistant ? "var(--nigeria)" : "none"}
            stroke={isResistant ? "none" : "var(--other)"}
            strokeWidth="1.5"
          />
        );
      })}
    </svg>
  );
}
