import * as React from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

export interface ComboboxOption {
  value: string;
  label: string;
}

interface ComboboxProps {
  options: ComboboxOption[];
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Shown in place of `placeholder` while the list is open for searching */
  searchPlaceholder?: string;
  emptyMessage?: string;
  className?: string;
  disabled?: boolean;
}

export function Combobox({
  options,
  value,
  onChange,
  placeholder = "Select option...",
  searchPlaceholder,
  emptyMessage = "No results found.",
  className,
  disabled = false,
}: ComboboxProps) {
  const [search, setSearch] = React.useState("");
  const [isOpen, setIsOpen] = React.useState(false);
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1);
  const [dropdownPosition, setDropdownPosition] = React.useState({ top: 0, left: 0, width: 0 });
  const inputRef = React.useRef<HTMLInputElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const portalRef = React.useRef<HTMLDivElement>(null);
  const itemRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const isMouseDownRef = React.useRef(false);

  const selectedOption = options.find((opt) => opt.value === value);

  // If the current value is not in the options, clear it (for data refresh scenarios)
  React.useEffect(() => {
    if (value && !selectedOption) {
      onChange("");
      setSearch("");
    }
  }, [value, selectedOption, onChange]);

  const filteredOptions = React.useMemo(() => {
    if (!search) return options;
    const searchLower = search.toLowerCase();
    return options.filter((opt) =>
      opt.label && opt.label.toLowerCase().includes(searchLower)
    );
  }, [options, search]);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setSearch("");
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleClear = () => {
    onChange("");
    setSearch("");
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    setSearch(e.target.value);
    setIsOpen(true);
    updateDropdownPosition();
    setHighlightedIndex(-1);
  };

  const updateDropdownPosition = React.useCallback(() => {
    if (!inputRef.current) return;
    const rect = inputRef.current.getBoundingClientRect();
    // Close if input scrolled completely out of view
    if (rect.bottom < 0 || rect.top > window.innerHeight) {
      setIsOpen(false);
      return;
    }
    setDropdownPosition({
      top: rect.bottom + 4,
      left: rect.left,
      width: Math.max(rect.width, 300),
    });
  }, []);

  const handleFocus = () => {
    if (disabled) return;
    // Don't auto-open on focus - only open when user explicitly interacts
    updateDropdownPosition();
  };

  const toggleDropdown = () => {
    if (disabled) return;
    setIsOpen((prev) => !prev);
    updateDropdownPosition();
    if (!isOpen) {
      inputRef.current?.focus();
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const nextFocus = e.relatedTarget as Node | null;
    if (nextFocus && portalRef.current?.contains(nextFocus)) {
      return;
    }
    // Don't close if user is clicking on the dropdown (tracked by isMouseDownRef)
    if (isMouseDownRef.current) {
      return;
    }
    // Delay slightly so mousedown/click on portal option completes first
    setTimeout(() => {
      if (
        document.activeElement !== inputRef.current &&
        !portalRef.current?.contains(document.activeElement)
      ) {
        setIsOpen(false);
      }
    }, 150);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        e.stopPropagation();
        if (!isOpen) {
          setIsOpen(true);
          updateDropdownPosition();
          setHighlightedIndex(0);
        } else {
          setHighlightedIndex((prev) =>
            prev < filteredOptions.length - 1 ? prev + 1 : prev
          );
        }
        break;
      case "ArrowUp":
        if (isOpen) {
          e.preventDefault();
          e.stopPropagation();
          setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
        }
        break;
      case "Enter":
        e.preventDefault();
        if (isOpen && highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
          handleSelect(filteredOptions[highlightedIndex].value);
        } else if (isOpen && filteredOptions.length === 1) {
          handleSelect(filteredOptions[0].value);
        } else {
          setIsOpen(false);
        }
        // Allow Enter to bubble to useKeyboardNavigation to move to next field
        break;
      case "Escape":
        if (isOpen) {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen(false);
          setHighlightedIndex(-1);
        }
        break;
      case "Tab":
        if (isOpen && highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
          handleSelect(filteredOptions[highlightedIndex].value);
        }
        setIsOpen(false);
        // Don't prevent default - allow Tab to move to next field
        break;
    }
  };

  // Keep dropdown anchored to input on scroll/resize while open
  React.useEffect(() => {
    if (!isOpen) return;
    updateDropdownPosition();
    const handleReposition = () => updateDropdownPosition();
    window.addEventListener("scroll", handleReposition, true);
    window.addEventListener("resize", handleReposition);
    return () => {
      window.removeEventListener("scroll", handleReposition, true);
      window.removeEventListener("resize", handleReposition);
    };
  }, [isOpen, updateDropdownPosition]);

  // Scroll highlighted item into view
  React.useEffect(() => {
    if (highlightedIndex >= 0 && itemRefs.current[highlightedIndex]) {
      itemRefs.current[highlightedIndex]?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [highlightedIndex]);

  // Close dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        portalRef.current &&
        !portalRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleMouseDownOutside = (event: MouseEvent) => {
      if (
        portalRef.current &&
        !portalRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        isMouseDownRef.current = false;
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("mousedown", handleMouseDownOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("mousedown", handleMouseDownOutside);
    };
  }, []);

  return (
    <div className="relative">
      <div className="relative">
        <Input
          ref={inputRef}
          value={search || (selectedOption?.label || "")}
          onChange={handleInputChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder={
            isOpen && searchPlaceholder ? searchPlaceholder : placeholder
          }
          disabled={disabled}
          className={cn("pr-16", className)}
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {!disabled && (
            <button
              type="button"
              tabIndex={-1}
              data-kbd-skip
              onClick={toggleDropdown}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Toggle dropdown"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={cn("transition-transform", isOpen && "rotate-180")}
              >
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
          )}
          {value && !disabled && (
            <button
              type="button"
              tabIndex={-1}
              data-kbd-skip
              onClick={handleClear}
              className="text-muted-foreground hover:text-foreground"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {isOpen &&
        createPortal(
          <div
            className="fixed z-[9999] bg-background border border-border rounded-md shadow-lg max-h-60 overflow-auto"
            style={{
              top: `${dropdownPosition.top}px`,
              left: `${dropdownPosition.left}px`,
              width: `${Math.max(dropdownPosition.width, 300)}px`, // Ensure minimum width for visibility
              minWidth: '300px',
            }}
            ref={portalRef}
          >
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-2 text-sm text-muted-foreground">
                {emptyMessage}
              </div>
            ) : (
              filteredOptions.map((option, index) => (
                <div
                  key={option.value}
                  ref={(el) => (itemRefs.current[index] = el)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    isMouseDownRef.current = true;
                    handleSelect(option.value);
                    setTimeout(() => {
                      isMouseDownRef.current = false;
                    }, 200);
                  }}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  className={cn(
                    "px-3 py-2 text-sm cursor-pointer flex items-center gap-2 select-none",
                    value === option.value && "bg-muted/80",
                    highlightedIndex === index && "bg-accent"
                  )}
                >
                  {value === option.value && (
                    <Check size={14} className="text-primary" />
                  )}
                  <span className={value === option.value ? "font-medium" : ""}>
                    {option.label}
                  </span>
                </div>
              ))
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
