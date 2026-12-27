import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';

export interface SelectMenuOption<T extends string> {
  value: T;
  label: string;
}

interface SelectMenuProps<T extends string> {
  value: T;
  options: ReadonlyArray<SelectMenuOption<T>>;
  onChange: (value: T) => void;
  ariaLabel: string;
  testId: string;
  className?: string;
}

/**
 * Select-only combobox/listbox (APG pattern). One DOM button is the sole
 * tab stop; the active option is exposed through aria-activedescendant. The
 * menu owns its keys while inside the left-panel control scope.
 */
export function SelectMenu<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  testId,
  className = '',
}: SelectMenuProps<T>): JSX.Element {
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();
  const optionId = (index: number) => `${testId}-option-${index}`;

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.getElementById(optionId(activeIndex))?.scrollIntoView({ block: 'nearest' });
  });

  const openMenu = () => {
    setActiveIndex(selectedIndex);
    setOpen(true);
  };

  const commit = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const { key } = event;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      if (!open) {
        openMenu();
        return;
      }
      const direction = key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((index) => (index + direction + options.length) % options.length);
      return;
    }
    if (key === 'Home' || key === 'End') {
      if (!open) return;
      event.preventDefault();
      event.stopPropagation();
      setActiveIndex(key === 'Home' ? 0 : options.length - 1);
      return;
    }
    if (key === 'Enter' || key === ' ' || key === 'Spacebar' || event.code === 'Space') {
      event.preventDefault();
      event.stopPropagation();
      if (!open) openMenu();
      else commit(activeIndex);
      return;
    }
    if (key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus({ preventScroll: true });
      return;
    }
    if (key === 'Tab' && open) setOpen(false);
  };

  const selected = options[selectedIndex];
  return (
    <div
      ref={wrapperRef}
      className={`select-menu ${open ? 'is-open' : ''} ${className}`.trim()}
      data-atlas-menu-open={open ? 'true' : 'false'}
      data-testid={`${testId}-menu`}
    >
      <button
        ref={triggerRef}
        id={`${testId}-trigger`}
        type="button"
        className="select-menu-trigger"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={open ? optionId(activeIndex) : undefined}
        data-testid={testId}
        data-value={value}
        title={selected?.label}
        onClick={() => {
          if (open) setOpen(false);
          else openMenu();
        }}
        onKeyDown={handleKeyDown}
      >
        <span className="select-menu-value">{selected?.label ?? ''}</span>
        <ChevronDown className="select-menu-chevron" size={14} strokeWidth={1.8} aria-hidden="true" />
      </button>
      {open && (
        <ul
          id={listboxId}
          className="select-menu-list"
          role="listbox"
          aria-label={ariaLabel}
          data-testid={`${testId}-listbox`}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={optionId(index)}
              role="option"
              aria-selected={option.value === value}
              data-testid={`${testId}-option-${option.value}`}
              className={`select-menu-option ${index === activeIndex ? 'is-active' : ''} ${option.value === value ? 'is-selected' : ''}`}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => commit(index)}
            >
              <span>{option.label}</span>
              {option.value === value && <Check size={13} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
