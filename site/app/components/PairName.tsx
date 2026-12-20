import type { PairInfo } from "~/data/types";

/** Species names are written in italics, the convention in microbiology. */
export function PairName({ pair }: { pair: PairInfo }) {
  return (
    <>
      <i>{pair.shortOrganism}</i> <span className="text-muted">·</span> {pair.group}
    </>
  );
}

/** The same name for places that only take plain text (labels, sentences). */
export const pairText = (pair: PairInfo) => `${pair.shortOrganism} and ${groupInText(pair)}`;

/** "Carbapenems" -> "carbapenems", but "Methicillin (MRSA)" keeps its capitals. */
export const groupInText = (pair: PairInfo) =>
  pair.group.charAt(0).toLowerCase() + pair.group.slice(1);

/** Pairs inside a sentence: "E. coli and carbapenems; K. pneumoniae and ...". */
export function PairList({ pairs }: { pairs: PairInfo[] }) {
  return pairs.map((pair, i) => (
    <span key={pair.id}>
      {i > 0 && "; "}
      <i>{pair.shortOrganism}</i> and {groupInText(pair)}
    </span>
  ));
}
