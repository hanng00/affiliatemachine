/**
 * The roof photo behind the heroes and the three steps, with the outline and
 * panels drawn on top as SVG so they stay sharp.
 *
 * Photo: WeRobotics via OpenAerialMap (Sweden, 2017), CC BY 4.0. The licence
 * requires the credit in the footer (Layout.tsx).
 */
type Point = [x: number, y: number];

// All coordinates are pixels in the uncropped photo; the panels are drawn to its scale.
const ROOF: Point[] = [[1076, 955], [1395, 680], [1493, 793], [1158, 1075]];
const CROPS = {
  desktop: { src: "/tak-desktop.webp", box: [375, 480, 1300, 700], line: 2 },
  mobil: { src: "/tak-mobil.webp", box: [923, 215, 620, 970], line: 2.6 },
  nara: { src: "/tak-nara.webp", box: [823, 540, 840, 560], line: 3 },
} as const;

/** Point on the roof slope: u along the ridge, v from ridge to eave. */
function onRoof(u: number, v: number): Point {
  const [a, b, c, d] = ROOF;
  const at = (i: 0 | 1) =>
    (1 - v) * ((1 - u) * a[i] + u * b[i]) + v * ((1 - u) * d[i] + u * c[i]);
  return [at(0), at(1)];
}

const COLS = 5;
const ROWS = 2;
const panels = Array.from({ length: COLS * ROWS }, (_, i) => {
  const u = 0.04 + (0.92 / COLS) * (i % COLS);
  const v = 0.34 + (0.58 / ROWS) * Math.floor(i / COLS);
  const [u1, v1] = [u + 0.92 / COLS - 0.008, v + 0.58 / ROWS - 0.02];
  return [onRoof(u, v), onRoof(u1, v), onRoof(u1, v1), onRoof(u, v1)];
});

type Crop = keyof typeof CROPS;
type Show = "photo" | "outline" | "panels";

function RoofDrawing({ crop, show, className = "" }: { crop: Crop; show: Show; className?: string }) {
  const { box, line } = CROPS[crop];
  const [x, y, w, h] = box;
  const points = (ps: Point[]) => ps.map(([px, py]) => `${(px - x).toFixed(1)},${(py - y).toFixed(1)}`).join(" ");

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="xMidYMid slice"
      className={`absolute inset-0 h-full w-full ${className}`}
    >
      {show === "panels" &&
        panels.map((p, i) => (
          <polygon key={i} points={points(p)} fill="#1B2A41" stroke="#6F86A6" strokeWidth={line / 3} />
        ))}
      <polygon
        points={points(ROOF)}
        fill="#fff"
        fillOpacity={show === "outline" ? 0.25 : 0}
        stroke="#fff"
        strokeWidth={line}
      />
      {ROOF.map(([px, py]) => (
        <circle key={px} cx={px - x} cy={py - y} r={line * 2} fill="#fff" stroke="#14202B" strokeWidth={line / 2} />
      ))}
    </svg>
  );
}

/** Close-up of the roof: bare, outlined or with panels. */
export function RoofCloseUp({ show, alt }: { show: Show; alt: string }) {
  const { src, box } = CROPS.nara;
  return (
    <div className="relative aspect-[3/2] overflow-hidden">
      <img src={src} alt={alt} width={box[2]} height={box[3]} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      {show !== "photo" && <RoofDrawing crop="nara" show={show} />}
    </div>
  );
}

/**
 * Photo opening shared by all pages. The site header lies on top of it. The box
 * sits below the photo on phones and on the photo on larger screens. On phones the
 * photo gives way, so the address field and its button fit on the
 * first screen, also above the cookie banner that every new visitor gets.
 */
export function PhotoHero({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="relative z-10">
      <div className="relative h-[clamp(14rem,100svh_-_20.5rem,34rem)] overflow-hidden bg-foreground md:h-[46rem]">
        {/* On phones the photo hangs from the bottom edge, so the panels show at any height. */}
        <div className="absolute inset-x-0 bottom-0 aspect-[620/970] translate-y-[9%] md:inset-0 md:aspect-auto md:translate-y-0">
          <picture>
            <source media="(min-width: 48rem)" srcSet={CROPS.desktop.src} />
            <img src={CROPS.mobil.src} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
          </picture>
          <RoofDrawing crop="mobil" show="panels" className="md:hidden" />
          <RoofDrawing crop="desktop" show="panels" className="hidden md:block" />
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(rgba(13,22,28,.88),rgba(13,22,28,.8)_7rem,transparent_12.5rem)] md:bg-[linear-gradient(90deg,rgba(13,22,28,.86),rgba(13,22,28,.74)_32%,rgba(13,22,28,.08)_60%,transparent)]" />
        <div className="absolute inset-x-0 top-0 hidden h-28 bg-linear-to-b from-[rgba(13,22,28,.7)] to-transparent md:block" />
        <div className="wrap relative pt-[4.5rem] md:pt-36">
          <h1 className="text-[clamp(1.75rem,8.6vw,2.75rem)] leading-[1.05] tracking-[-0.03em] text-white md:max-w-[10em] md:text-[clamp(2.375rem,5vw,4.5rem)]">
            {title}
          </h1>
        </div>
      </div>
      <div className="wrap pb-4 pt-6 md:absolute md:inset-x-0 md:bottom-16 md:py-0">
        <div className="md:max-w-xl md:rounded md:bg-white md:p-6">{children}</div>
      </div>
    </section>
  );
}
