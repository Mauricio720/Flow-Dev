import { useId } from "react";
import type { ModuleOf } from "../../moduleContract";

type Condition = ModuleOf<"simulation">["conditions"][number];
type Props = { condition: Condition; selected: string[]; onChange: (optionIds: string[]) => void };

export function ConditionField({ condition, selected, onChange }: Props) {
  const name = useId();
  const toggle = (id: string) => {
    if (!condition.multiple) return onChange([id]);
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  };
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-medium text-ink">{condition.label}</legend>
      {condition.options.map((option) => (
        <label key={option.id} className="flex cursor-pointer items-center gap-3 rounded-md border border-line p-2 text-sm text-ink-2 has-[:checked]:border-ink-3 has-[:checked]:font-medium has-[:checked]:text-ink">
          <input type={condition.multiple ? "checkbox" : "radio"} name={name} checked={selected.includes(option.id)} onChange={() => toggle(option.id)} className="size-4 accent-primary" />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
