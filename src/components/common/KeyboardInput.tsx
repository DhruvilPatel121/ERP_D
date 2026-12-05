import { forwardRef, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

interface KeyboardInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /**
   * Automatically select all text when focused
   */
  selectOnFocus?: boolean;
  /**
   * Automatically focus on mount
   */
  autoFocus?: boolean;
}

export const KeyboardInput = forwardRef<HTMLInputElement, KeyboardInputProps>(
  ({ selectOnFocus = true, autoFocus = false, ...props }, ref) => {
    const internalRef = useRef<HTMLInputElement>(null);
    const inputRef = (ref as React.RefObject<HTMLInputElement>) || internalRef;

    useEffect(() => {
      if (autoFocus && inputRef.current) {
        inputRef.current.focus();
        if (selectOnFocus) {
          inputRef.current.select();
        }
      }
    }, [autoFocus, selectOnFocus, inputRef]);

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      if (selectOnFocus) {
        e.target.select();
      }
      props.onFocus?.(e);
    };

    return (
      <Input
        ref={inputRef}
        {...props}
        onFocus={handleFocus}
        onKeyDown={(e) => {
          // Prevent form submission when Enter is pressed in input
          if (e.key === 'Enter') {
            e.preventDefault();
          }
          props.onKeyDown?.(e);
        }}
      />
    );
  }
);

KeyboardInput.displayName = 'KeyboardInput';

interface KeyboardSelectProps {
  value?: string;
  onValueChange?: (value: string) => void;
  children: React.ReactNode;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
}

export const KeyboardSelect = forwardRef<HTMLButtonElement, KeyboardSelectProps>(
  ({ value, onValueChange, children, placeholder, autoFocus = false, className }, ref) => {
    const internalRef = useRef<HTMLButtonElement>(null);
    const triggerRef = (ref as React.RefObject<HTMLButtonElement>) || internalRef;

    useEffect(() => {
      if (autoFocus && triggerRef.current) {
        triggerRef.current.focus();
      }
    }, [autoFocus, triggerRef]);

    return (
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger ref={triggerRef} className={className}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {children}
        </SelectContent>
      </Select>
    );
  }
);

KeyboardSelect.displayName = 'KeyboardSelect';

interface KeyboardTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  selectOnFocus?: boolean;
  autoFocus?: boolean;
}

export const KeyboardTextarea = forwardRef<HTMLTextAreaElement, KeyboardTextareaProps>(
  ({ selectOnFocus = true, autoFocus = false, ...props }, ref) => {
    const internalRef = useRef<HTMLTextAreaElement>(null);
    const textareaRef = (ref as React.RefObject<HTMLTextAreaElement>) || internalRef;

    useEffect(() => {
      if (autoFocus && textareaRef.current) {
        textareaRef.current.focus();
        if (selectOnFocus) {
          textareaRef.current.select();
        }
      }
    }, [autoFocus, selectOnFocus, textareaRef]);

    const handleFocus = (e: React.FocusEvent<HTMLTextAreaElement>) => {
      if (selectOnFocus) {
        e.target.select();
      }
      props.onFocus?.(e);
    };

    return (
      <Textarea
        ref={textareaRef}
        {...props}
        onFocus={handleFocus}
      />
    );
  }
);

KeyboardTextarea.displayName = 'KeyboardTextarea';
