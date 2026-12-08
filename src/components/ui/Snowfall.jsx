// Light, slow snow over a photo. Decorative only; hidden in calm mode
// and when the device asks for less motion (see entry.css).

// A fixed pseudo-random spread, made once, so the snow never jumps on re-render.
function makeFlakes(count) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => {
    const size = 2 + rnd() * 3.5;
    return {
      left: `${rnd() * 100}%`,
      width: `${size}px`,
      height: `${size}px`,
      opacity: 0.35 + rnd() * 0.5,
      animationDuration: `${9 + rnd() * 9}s`,
      animationDelay: `${-rnd() * 18}s`,
      '--drift': `${-6 + rnd() * 4}vw`,
    };
  });
}
const FLAKES = makeFlakes(70);

export default function Snowfall({ count = 70 }) {
  return (
    <div className="sa-snow" aria-hidden="true">
      {FLAKES.slice(0, count).map((style, i) => <span key={i} style={style} />)}
    </div>
  );
}
