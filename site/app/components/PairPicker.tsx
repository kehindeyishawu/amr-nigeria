import { type ReactNode, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import type { PairInfo } from "~/data/types";

/**
 * The chosen pair, also kept in the address (?pair=...) so a view can be shared.
 *
 * Pages are pre-rendered without any ?pair=, so the first paint must show the
 * default too, or React would find HTML it didn't expect. The address is read
 * straight afterwards, in the effect.
 */
export function usePair(pairs: PairInfo[]): [PairInfo, (id: string) => void] {
  const [params, setParams] = useSearchParams();
  const [selected, setSelected] = useState(pairs[0] as PairInfo);
  const inAddress = params.get("pair");

  useEffect(() => {
    const found = pairs.find((p) => p.id === inAddress);
    if (found) setSelected(found);
  }, [inAddress, pairs]);

  function choose(id: string) {
    const found = pairs.find((p) => p.id === id);
    if (!found) return;
    setSelected(found); // at once, without waiting for the address to update
    setParams({ pair: id }, { replace: true, preventScrollReset: true });
  }
  return [selected, choose];
}

interface Props {
  pairs: PairInfo[];
  selected: PairInfo;
  onChoose: (id: string) => void;
}

/** Two questions: which bacterium, then which of the antibiotics tested on it. */
export function PairPicker({ pairs, selected, onChoose }: Props) {
  const organisms = [...new Set(pairs.map((p) => p.organism))];
  const groups = pairs.filter((p) => p.organism === selected.organism);

  function chooseOrganism(organism: string) {
    const options = pairs.filter((p) => p.organism === organism);
    // Keep the same antibiotic when the new bacterium has it too.
    const next = options.find((p) => p.group === selected.group) ?? options[0];
    if (next) onChoose(next.id);
  }

  return (
    <div className="space-y-4">
      <Choices legend="Bacterium" name="organism">
        {organisms.map((o) => (
          <Choice
            key={o}
            name="organism"
            checked={o === selected.organism}
            onChange={() => chooseOrganism(o)}
          >
            <i>{o}</i>
          </Choice>
        ))}
      </Choices>
      <Choices legend="Antibiotic group" name="group">
        {groups.map((p) => (
          <Choice
            key={p.id}
            name="group"
            checked={p.id === selected.id}
            onChange={() => onChoose(p.id)}
          >
            {p.group}
          </Choice>
        ))}
      </Choices>
    </div>
  );
}

function Choices(props: { legend: string; name: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{props.legend}</legend>
      <div className="flex flex-wrap gap-2">{props.children}</div>
    </fieldset>
  );
}

function Choice(props: {
  name: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <label className="cursor-pointer rounded-full border border-line bg-surface px-4 py-2 text-sm hover:border-link has-checked:border-nigeria has-checked:bg-tint has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-link">
      <input
        type="radio"
        name={props.name}
        checked={props.checked}
        onChange={props.onChange}
        className="mr-2 accent-nigeria"
      />
      {props.children}
    </label>
  );
}
