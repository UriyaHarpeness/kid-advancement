const COLORS = ['#ec5f6f', '#4c9be0', '#5fc583', '#ff9a4a', '#9b6ce0', '#ffffff'];

/** Falls once and disappears. Positions are fixed so it needs no randomness. */
export function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 61) % 100}%`,
            background: COLORS[i % COLORS.length],
            animationDelay: `${((i * 7) % 12) / 10}s`,
            animationDuration: `${2.4 + ((i * 5) % 9) / 6}s`,
          }}
        />
      ))}
    </div>
  );
}
