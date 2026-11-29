type InterleavedDiagramLabels = {
  /** Read aloud and shown under the figure. */
  caption: string;
  /** Prefix for each segment's heading, e.g. "Segment". */
  segment: string;
  start: string;
  end: string;
};

/** Points written into each segment: every point but the first appears twice. */
const SEGMENTS = [
  { start: "P0", end: "P1" },
  { start: "P1", end: "P2" },
  { start: "P2", end: "P3" },
] as const;

const FLOATS_PER_SEGMENT = 6;

/** Float indices a block of three covers, e.g. "6, 7, 8". */
const indexRange = (first: number) => `${first}, ${first + 1}, ${first + 2}`;

/**
 * Three segments of one interleaved buffer: each block is three floats, an
 * xyz. `instanceStart` reads the first block of every six floats and
 * `instanceEnd` the second, both from the same array.
 */
const InterleavedDiagram = ({
  labels,
}: {
  labels: InterleavedDiagramLabels;
}) => {
  return (
    <figure className="my-6">
      <div className="grid grid-cols-3 gap-2" dir="ltr">
        {SEGMENTS.map(({ start, end }, segment) => {
          const offset = segment * FLOATS_PER_SEGMENT;

          return (
            <div key={start} className="flex flex-col gap-1">
              <p className="text-center text-xs text-muted-foreground">
                {labels.segment} {segment}
              </p>
              <div className="grid grid-cols-2 gap-1">
                <div className="rounded border border-gold/60 bg-gold/15 px-1 py-2 text-center">
                  <p className="font-semibold text-gold">{start}</p>
                  <p className="text-xs text-muted-foreground">
                    {indexRange(offset)}
                  </p>
                </div>
                <div className="rounded border border-parchment/40 bg-parchment/10 px-1 py-2 text-center">
                  <p className="font-semibold text-parchment">{end}</p>
                  <p className="text-xs text-muted-foreground">
                    {indexRange(offset + 3)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="font-semibold text-gold">instanceStart</dt>
        <dd className="text-parchment/90">
          {labels.start}: offset 0, stride {FLOATS_PER_SEGMENT}
        </dd>
        <dt className="font-semibold text-parchment">instanceEnd</dt>
        <dd className="text-parchment/90">
          {labels.end}: offset 3, stride {FLOATS_PER_SEGMENT}
        </dd>
      </dl>

      <figcaption className="mt-3 text-sm text-muted-foreground">
        {labels.caption}
      </figcaption>
    </figure>
  );
};

export type { InterleavedDiagramLabels };
export default InterleavedDiagram;
