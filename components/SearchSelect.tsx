"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

interface Option {
  value: string;
  label: string;
}

// A dropdown you can type in to filter, for long lists on the public site.
// The chosen value is submitted under `name`.
export default function SearchSelect({
  id,
  name,
  options,
  placeholder,
  required,
}: {
  id: string;
  name: string;
  options: Option[];
  placeholder: string;
  required?: boolean;
}) {
  const [selected, setSelected] = useState<Option | null>(null);
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Every typed word must appear somewhere in the label, in any order.
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = options.filter((o) => words.every((w) => o.label.toLowerCase().includes(w)));

  const close = () => {
    setIsOpen(false);
    setQuery("");
    setActive(0);
  };
  const choose = (option: Option) => {
    setSelected(option);
    close();
  };

  // Typed text is only a filter, so the field is valid once an option is chosen.
  useEffect(() => {
    inputRef.current?.setCustomValidity(required && !selected ? "Choose an option from the list." : "");
  }, [required, selected]);

  useEffect(() => {
    const form = inputRef.current?.form;
    const clear = () => {
      setSelected(null);
      setQuery("");
    };
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, isOpen]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!isOpen) return setIsOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => Math.min(Math.max(i + step, 0), Math.max(matches.length - 1, 0)));
    } else if (e.key === "Enter" && isOpen) {
      e.preventDefault();
      if (matches[active]) choose(matches[active]);
    } else if (e.key === "Escape") {
      close();
    }
  };

  return (
    <div className="search-select">
      <input type="hidden" name={name} value={selected?.value ?? ""} />
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={isOpen && matches[active] ? `${id}-${matches[active].value}` : undefined}
        autoComplete="off"
        placeholder={selected && isOpen ? selected.label : placeholder}
        value={isOpen ? query : (selected?.label ?? "")}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        onClick={() => setIsOpen(true)}
        onBlur={close}
        onKeyDown={onKeyDown}
      />
      {/* The same chevron as the admin dropdowns; clicks fall through to the input. */}
      <svg className={`search-select__caret${isOpen ? " is-open" : ""}`} viewBox="0 0 24 24" aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
      </svg>
      {isOpen && (
        // preventDefault keeps focus in the input while an option is clicked.
        <ul className="search-select__list" id={`${id}-list`} role="listbox" ref={listRef} onMouseDown={(e) => e.preventDefault()}>
          {matches.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-${o.value}`}
              role="option"
              aria-selected={o.value === selected?.value}
              className={i === active ? "is-active" : undefined}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(o)}
            >
              {o.label}
            </li>
          ))}
          {matches.length === 0 && <li className="search-select__empty">No match found</li>}
        </ul>
      )}
    </div>
  );
}
