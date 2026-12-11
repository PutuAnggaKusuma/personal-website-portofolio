"use client";

import { useEffect, useRef, useState } from "react";

export interface SelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  id: string;
  labelId: string;
  options: SelectOption[];
  value: string;
  placeholder: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  hasError?: boolean;
  allowCustom?: boolean;
  searchable?: boolean;
  placement?: "bottom" | "top";
  size?: "md" | "sm";
  onChange: (value: string) => void;
  onBlur?: () => void;
}

export default function SearchableSelect({
  id,
  labelId,
  options,
  value,
  placeholder,
  searchPlaceholder = "Cari pilihan...",
  disabled = false,
  hasError = false,
  allowCustom = false,
  searchable = true,
  placement = "bottom",
  size = "md",
  onChange,
  onBlur,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const optionsRef = useRef(options);
  const valueRef = useRef(value);
  const onBlurRef = useRef(onBlur);

  useEffect(() => {
    optionsRef.current = options;
    valueRef.current = value;
    onBlurRef.current = onBlur;
  }, [options, value, onBlur]);

  const selectedOption = options.find(
    (opt) => opt.value.toLowerCase() === value.toLowerCase()
  );
  const displayLabel = selectedOption ? selectedOption.label : value;

  const trimmedQuery = query.trim();
  const normalizedQuery = trimmedQuery.toLowerCase();
  const filteredOptions = normalizedQuery
    ? options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(normalizedQuery) ||
        opt.value.toLowerCase().includes(normalizedQuery)
    )
    : options;

  const hasExactMatch = options.some(
    (opt) =>
      opt.label.toLowerCase() === normalizedQuery ||
      opt.value.toLowerCase() === normalizedQuery
  );
  const showCustomOption =
    allowCustom && trimmedQuery.length > 0 && !hasExactMatch;

  useEffect(() => {
    if (!open) return;

    const frameId = window.requestAnimationFrame(() => {
      if (searchable) {
        searchInputRef.current?.focus();
      } else {
        const activeIndex = optionsRef.current.findIndex(
          (opt) => opt.value.toLowerCase() === valueRef.current.toLowerCase()
        );
        const focusTarget =
          optionRefs.current[activeIndex >= 0 ? activeIndex : 0];
        focusTarget?.focus();
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [open, searchable]);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setQuery("");
        onBlurRef.current?.();
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
        triggerRef.current?.focus();
        onBlurRef.current?.();
      }
    }

    document.addEventListener("pointerdown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function selectValue(nextValue: string) {
    onChange(nextValue);
    setOpen(false);
    setQuery("");
    window.requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      optionRefs.current[0]?.focus();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const exactMatch = filteredOptions.find(
        (opt) =>
          opt.label.toLowerCase() === normalizedQuery ||
          opt.value.toLowerCase() === normalizedQuery
      );
      if (exactMatch) {
        selectValue(exactMatch.value);
      } else if (filteredOptions.length === 1) {
        selectValue(filteredOptions[0].value);
      } else if (showCustomOption) {
        selectValue(trimmedQuery);
      }
    }
  }

  function handleOptionKeyDown(
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
    totalCount: number
  ) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = (index + 1) % totalCount;
      optionRefs.current[next]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (index === 0) {
        if (searchable) {
          searchInputRef.current?.focus();
        } else {
          optionRefs.current[totalCount - 1]?.focus();
        }
      } else {
        optionRefs.current[index - 1]?.focus();
      }
    }
  }

  function handleContainerBlur(e: React.FocusEvent<HTMLDivElement>) {
    if (!open) return;
    const nextTarget = e.relatedTarget as Node | null;
    if (!nextTarget || !e.currentTarget.contains(nextTarget)) {
      setOpen(false);
      setQuery("");
      onBlur?.();
    }
  }

  const totalActionable =
    filteredOptions.length + (showCustomOption ? 1 : 0);

  return (
    <div
      ref={containerRef}
      onBlur={handleContainerBlur}
      className="relative"
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-labelledby={`${labelId} ${id}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (disabled) return;
          if (open) {
            setQuery("");
            setOpen(false);
            onBlur?.();
          } else {
            setOpen(true);
          }
        }}
        className={`flex w-full items-center justify-between rounded-lg border text-left transition-colors focus-visible:outline-none ${size === "sm"
          ? "min-h-[34px] gap-2 px-2.5 py-1 text-xs font-medium"
          : "min-h-[42px] gap-3 px-3.5 py-2 text-sm"
          } ${disabled
            ? "cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-400"
            : hasError
              ? "cursor-pointer border-red-500 bg-white text-neutral-900 focus-visible:border-red-600 focus-visible:ring-2 focus-visible:ring-red-500/15"
              : open
                ? "cursor-pointer border-neutral-900 bg-white text-neutral-900 ring-2 ring-neutral-900/12"
                : "cursor-pointer border-neutral-300 bg-white text-neutral-900 hover:border-neutral-400 focus-visible:border-neutral-900 focus-visible:ring-2 focus-visible:ring-neutral-900/12"
          }`}
      >
        <span
          className={`truncate ${displayLabel
            ? size === "sm"
              ? "font-medium"
              : "font-normal"
            : "text-neutral-500"
            }`}
        >
          {displayLabel || placeholder}
        </span>

        <span
          aria-hidden="true"
          className={`flex shrink-0 items-center justify-center rounded-md transition-colors ${size === "sm" ? "h-5 w-5" : "h-6 w-6"
            } ${disabled
              ? "bg-neutral-200/70 text-neutral-400"
              : "bg-neutral-100 text-neutral-600"
            }`}
        >
          <svg
            width={size === "sm" ? "12" : "14"}
            height={size === "sm" ? "12" : "14"}
            viewBox="0 0 16 16"
            fill="none"
            className={`transition-transform duration-150 ${open ? "rotate-180" : ""
              }`}
          >
            <path
              d="M4 6L8 10L12 6"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>

      {open && !disabled && (
        <div
          className={`absolute left-0 z-30 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg ${size === "sm" ? "min-w-[138px] w-max" : "right-0 p-2"
            } ${placement === "top" ? "bottom-full mb-2" : "mt-2"}`}
        >
          {searchable && (
            <div className="mb-2 border-b border-neutral-100 pb-2">
              <label htmlFor={`${id}-search`} className="sr-only">
                {searchPlaceholder}
              </label>
              <input
                ref={searchInputRef}
                id={`${id}-search`}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-neutral-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900/12"
              />
            </div>
          )}

          <div role="listbox" aria-labelledby={labelId} className="max-h-60 overflow-y-auto space-y-0.5">
            {filteredOptions.length === 0 && !showCustomOption ? (
              <p className="px-3 py-2 text-xs text-neutral-500">
                Tidak ada pilihan yang cocok.
              </p>
            ) : (
              <>
                {filteredOptions.map((opt, index) => {
                  const isSelected =
                    opt.value.toLowerCase() === value.toLowerCase();
                  return (
                    <button
                      key={opt.value}
                      ref={(el) => {
                        optionRefs.current[index] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => selectValue(opt.value)}
                      onKeyDown={(e) =>
                        handleOptionKeyDown(e, index, totalActionable)
                      }
                      className={`flex min-h-[38px] w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${isSelected
                        ? "bg-neutral-900 font-medium text-white focus-visible:ring-white/80"
                        : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:bg-neutral-100 focus-visible:ring-neutral-900"
                        }`}
                    >
                      <span>{opt.label}</span>
                      {isSelected && (
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 16 16"
                          fill="none"
                          aria-hidden="true"
                          className="shrink-0"
                        >
                          <path
                            d="M3.5 8.5L6.5 11.5L12.5 4.5"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </button>
                  );
                })}

                {showCustomOption && (
                  <button
                    ref={(el) => {
                      optionRefs.current[filteredOptions.length] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => selectValue(trimmedQuery)}
                    onKeyDown={(e) =>
                      handleOptionKeyDown(
                        e,
                        filteredOptions.length,
                        totalActionable
                      )
                    }
                    className="flex min-h-[38px] w-full items-center gap-2 rounded-lg border border-dashed border-neutral-300 px-3 py-2 text-left text-sm font-medium text-neutral-900 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-900 cursor-pointer"
                  >
                    <span>+ Gunakan &ldquo;{trimmedQuery}&rdquo;</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
