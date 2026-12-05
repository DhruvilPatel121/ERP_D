import { useEffect, useRef, useState, useCallback } from 'react';

interface KeyboardNavigationOptions {
  /**
   * Callback when Enter is pressed on the last field
   */
  onSubmit?: () => void;
  /**
   * Callback when Escape is pressed
   */
  onCancel?: () => void;
  /**
   * Enable arrow key navigation
   */
  enableArrowKeys?: boolean;
  /**
   * Enable Enter key to move to next field
   */
  enableEnterNavigation?: boolean;
  /**
   * Selector for form fields to navigate (only data-entry fields)
   */
  fieldSelector?: string;
  /**
   * Callback when Delete is pressed
   */
  onDelete?: () => void;
  /**
   * Callback when F2 is pressed (edit mode)
   */
  onEdit?: () => void;
  /**
   * Callback when Ctrl+S is pressed (save)
   */
  onSave?: () => void;
  /**
   * Callback when Ctrl+N is pressed (new item)
   */
  onNew?: () => void;
  /**
   * Selector for navigable items (cards, rows, etc.)
   */
  itemSelector?: string;
  /**
   * Callback when an item is selected with Enter
   */
  onItemSelect?: (index: number) => void;
  /**
   * Auto-focus first field on mount
   */
  autoFocus?: boolean;
}

/**
 * Custom hook for keyboard navigation in forms and tables
 * Mimics desktop application keyboard behavior
 */
export function useKeyboardNavigation(options: KeyboardNavigationOptions = {}) {
  const {
    onSubmit,
    onCancel,
    enableArrowKeys = true,
    enableEnterNavigation = true,
    fieldSelector = 'input:not([type="hidden"]):not([disabled]):not([data-kbd-skip]), select:not([disabled]):not([data-kbd-skip]), textarea:not([disabled]):not([data-kbd-skip]), button:not([disabled]):not([data-kbd-skip]):not([tabindex="-1"]), [data-kbd-field]:not([disabled]):not([data-kbd-skip])',
    onDelete,
    onEdit,
    onSave,
    onNew,
    itemSelector,
    onItemSelect,
    autoFocus = true,
  } = options;

  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const selectedIndexRef = useRef<number>(-1);
  const hasAutoFocusedRef = useRef<boolean>(false);

  const callbacksRef = useRef({
    onSubmit,
    onCancel,
    onDelete,
    onEdit,
    onSave,
    onNew,
    onItemSelect,
  });
  callbacksRef.current = {
    onSubmit,
    onCancel,
    onDelete,
    onEdit,
    onSave,
    onNew,
    onItemSelect,
  };

  useEffect(() => {
    selectedIndexRef.current = selectedIndex;
  }, [selectedIndex]);

  // Auto-focus first data-entry field only once on mount
  useEffect(() => {
    if (!autoFocus || hasAutoFocusedRef.current) return;
    const container = containerRef.current;
    if (!container) return;
    const dataFieldSelector =
      'input:not([type="hidden"]):not([disabled]):not([data-kbd-skip]), select:not([disabled]):not([data-kbd-skip]), textarea:not([disabled]):not([data-kbd-skip]), [data-kbd-field]:not([disabled]):not([data-kbd-skip])';
    const firstField =
      (container.querySelector(dataFieldSelector) as HTMLElement | null) ||
      (container.querySelector(fieldSelector) as HTMLElement | null);
    if (firstField) {
      hasAutoFocusedRef.current = true;
      firstField.focus();
      if (firstField.tagName === 'INPUT') {
        (firstField as HTMLInputElement).select();
      }
    }
  }, [autoFocus, fieldSelector]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const getNavigableFields = () =>
      Array.from(container.querySelectorAll(fieldSelector)).filter((el) => {
        const htmlEl = el as HTMLElement;
        // Skip header toolbar buttons (Cancel/Back/Create at top) so form order stays top-to-bottom
        if (htmlEl.closest('.page-panel-header') && htmlEl.tagName === 'BUTTON') {
          return false;
        }
        return htmlEl.offsetParent !== null;
      });

    const moveToNextField = (currentElement: HTMLElement) => {
      const fields = getNavigableFields();
      const currentIndex = fields.indexOf(currentElement);

      if (currentIndex >= 0 && currentIndex < fields.length - 1) {
        const nextField = fields[currentIndex + 1] as HTMLElement;
        nextField.focus();

        if (nextField.tagName === 'INPUT') {
          (nextField as HTMLInputElement).select();
        }
      } else if (callbacksRef.current.onSubmit && currentIndex === fields.length - 1) {
        callbacksRef.current.onSubmit();
      }
    };

    const moveToPreviousField = (currentElement: HTMLElement) => {
      const fields = getNavigableFields();
      const currentIndex = fields.indexOf(currentElement);

      if (currentIndex > 0) {
        const prevField = fields[currentIndex - 1] as HTMLElement;
        prevField.focus();

        if (prevField.tagName === 'INPUT') {
          (prevField as HTMLInputElement).select();
        }
      }
    };

    const highlightItem = (items: Element[], index: number) => {
      items.forEach((item, i) => {
        (item as HTMLElement).style.outline = i === index ? '2px solid #3b82f6' : '';
        (item as HTMLElement).style.outlineOffset = i === index ? '2px' : '';
      });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isFormField = target.matches(fieldSelector);
      const isTextarea = target.tagName === 'TEXTAREA';
      const isSelect = target.tagName === 'SELECT';
      const isKbdField = target.hasAttribute('data-kbd-field');
      const isSwitch = target.getAttribute('role') === 'switch';
      const cbs = callbacksRef.current;
      const currentSelectedIndex = selectedIndexRef.current;

      // Handle Enter key
      if (e.key === 'Enter' && enableEnterNavigation) {
        // If in textarea, allow Enter for new lines unless Ctrl+Enter
        if (isTextarea && !e.ctrlKey) {
          return;
        }

        // If in select, Enter selects and moves to next
        if (isSelect) {
          e.preventDefault();
          moveToNextField(target);
          return;
        }

        // If in Switch, Enter moves to next field (Space toggles)
        if (isSwitch) {
          e.preventDefault();
          moveToNextField(target);
          return;
        }

        // If in Shadcn Select trigger (data-kbd-field), trigger click to open
        if (isKbdField) {
          e.preventDefault();
          target.click();
          return;
        }

        // If on a button, activate/click it
        if (target.tagName === 'BUTTON' || target.getAttribute('role') === 'button') {
          e.preventDefault();
          target.click();
          return;
        }

        // If in regular input, move to next field
        if (isFormField && !e.ctrlKey) {
          e.preventDefault();
          moveToNextField(target);
          return;
        }

        // If we have item navigation and an item is selected
        if (itemSelector && currentSelectedIndex >= 0 && cbs.onItemSelect) {
          e.preventDefault();
          cbs.onItemSelect(currentSelectedIndex);
          return;
        }

        // If not in a form field, submit
        if (cbs.onSubmit) {
          e.preventDefault();
          cbs.onSubmit();
        }
      }

      // Handle Ctrl+Enter to submit
      if (e.key === 'Enter' && e.ctrlKey && cbs.onSubmit) {
        e.preventDefault();
        cbs.onSubmit();
      }

      // Handle Escape key
      if (e.key === 'Escape' && cbs.onCancel) {
        e.preventDefault();
        cbs.onCancel();
      }

      // Handle Arrow keys for item navigation
      if (itemSelector && !isFormField) {
        const items = Array.from(container.querySelectorAll(itemSelector));
        if (items.length > 0) {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            const nextIndex = currentSelectedIndex < items.length - 1 ? currentSelectedIndex + 1 : 0;
            setSelectedIndex(nextIndex);
            highlightItem(items, nextIndex);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            const prevIndex = currentSelectedIndex > 0 ? currentSelectedIndex - 1 : items.length - 1;
            setSelectedIndex(prevIndex);
            highlightItem(items, prevIndex);
          } else if (e.key === 'Home') {
            e.preventDefault();
            setSelectedIndex(0);
            highlightItem(items, 0);
          } else if (e.key === 'End') {
            e.preventDefault();
            setSelectedIndex(items.length - 1);
            highlightItem(items, items.length - 1);
          }
        }
      }

      // Handle Arrow keys for form fields & buttons
      if (enableArrowKeys && isFormField) {
        const isButton = target.tagName === 'BUTTON';
        if (e.key === 'ArrowDown' || (isButton && e.key === 'ArrowRight')) {
          e.preventDefault();
          moveToNextField(target);
        } else if (e.key === 'ArrowUp' || (isButton && e.key === 'ArrowLeft')) {
          e.preventDefault();
          moveToPreviousField(target);
        }
      }

      // Handle Delete key
      if (e.key === 'Delete' && cbs.onDelete && !isFormField) {
        e.preventDefault();
        cbs.onDelete();
      }

      // Handle F2 key: Create / Save in forms (onSubmit / onSave), or Edit in list/detail views
      if (e.key === 'F2') {
        if (cbs.onSubmit) {
          e.preventDefault();
          cbs.onSubmit();
        } else if (cbs.onSave) {
          e.preventDefault();
          cbs.onSave();
        } else if (cbs.onEdit) {
          e.preventDefault();
          cbs.onEdit();
        }
      }

      // Handle Ctrl+S (save / submit)
      if (e.key === 's' && e.ctrlKey && (cbs.onSave || cbs.onSubmit)) {
        e.preventDefault();
        (cbs.onSave || cbs.onSubmit)?.();
      }

      // Handle Ctrl+N (new)
      if (e.key === 'n' && e.ctrlKey && cbs.onNew) {
        e.preventDefault();
        cbs.onNew();
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    return () => container.removeEventListener('keydown', handleKeyDown);
  }, [
    enableArrowKeys,
    enableEnterNavigation,
    fieldSelector,
    itemSelector,
  ]);

  return { containerRef, selectedIndex, setSelectedIndex };
}

/**
 * Hook for table row keyboard navigation
 * Uses useState for selectedIndex to trigger re-renders
 */
export function useTableKeyboardNavigation<T>(
  items: T[],
  options: {
    onSelect?: (item: T) => void;
    onEdit?: (item: T) => void;
    onDelete?: (item: T) => void;
    onNavigate?: (index: number) => void;
  } = {}
) {
  const { onSelect, onEdit, onDelete, onNavigate } = options;
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const selectedIndexRef = useRef(selectedIndex);

  // Keep ref in sync with state
  useEffect(() => {
    selectedIndexRef.current = selectedIndex;
  }, [selectedIndex]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    if (items.length === 0) return;
    const currentIndex = selectedIndexRef.current;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (currentIndex === -1) {
          setSelectedIndex(0);
          onNavigate?.(0);
        } else if (currentIndex < items.length - 1) {
          const nextIndex = currentIndex + 1;
          setSelectedIndex(nextIndex);
          onNavigate?.(nextIndex);
        }
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (currentIndex === -1) {
          setSelectedIndex(0);
          onNavigate?.(0);
        } else if (currentIndex > 0) {
          const prevIndex = currentIndex - 1;
          setSelectedIndex(prevIndex);
          onNavigate?.(prevIndex);
        }
        break;
      case 'Enter':
        if (currentIndex >= 0 && onSelect) {
          e.preventDefault();
          onSelect(items[currentIndex]);
        }
        break;
      case 'F2':
        if (currentIndex >= 0 && onEdit) {
          e.preventDefault();
          onEdit(items[currentIndex]);
        }
        break;
      case 'Delete':
        if (currentIndex >= 0 && onDelete) {
          e.preventDefault();
          onDelete(items[currentIndex]);
        }
        break;
      case 'Home':
        e.preventDefault();
        setSelectedIndex(0);
        onNavigate?.(0);
        break;
      case 'End':
        e.preventDefault();
        setSelectedIndex(items.length - 1);
        onNavigate?.(items.length - 1);
        break;
    }
  }, [items, onSelect, onEdit, onDelete, onNavigate]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return { selectedIndex, setSelectedIndex };
}
