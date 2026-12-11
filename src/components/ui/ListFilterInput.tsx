import { forwardRef, type KeyboardEvent } from "react";
import type { FocusZone } from "~/lib/focus-zones";
import { Icon } from "./Icon";

/**
 * Small filter box above the project and session lists. Esc clears it (and,
 * when already empty, hands focus back to the list), ↓ moves into the first
 * match and Enter opens it.
 */
export const ListFilterInput = forwardRef<
  HTMLInputElement,
  {
    zone: FocusZone;
    value: string;
    placeholder: string;
    onChange: (value: string) => void;
    /** Focus the first shown row; false when nothing matches. */
    onEnterList: () => boolean;
    /** Open the first shown row. */
    onOpenFirst: () => void;
  }
>(function ListFilterInput({ zone, value, placeholder, onChange, onEnterList, onOpenFirst }, ref) {
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (value) onChange("");
      else onEnterList();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      onEnterList();
    } else if (e.key === "Enter") {
      e.preventDefault();
      onOpenFirst();
    }
  };
  return (
    <div className="mc-list-filter" data-list-filter={zone}>
      <Icon name="search" size={12} />
      <input
        ref={ref}
        type="text"
        value={value}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        aria-label={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
      />
      {value && (
        <button
          type="button"
          className="mc-list-filter__clear"
          title="Clear filter"
          aria-label="Clear filter"
          tabIndex={-1}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onChange("")}
        >
          <Icon name="x" size={11} />
        </button>
      )}
    </div>
  );
});
