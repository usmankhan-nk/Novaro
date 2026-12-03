'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Category } from '@/types/category';

interface CategorySelectProps {
  categories: Category[];
  value: string;
  onChange: (value: string) => void;
}

export default function CategorySelect({ categories, value, onChange }: CategorySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const listId = useId();

  const selectedIndex = categories.findIndex((category) => category.name === value);
  const selectedLabel = selectedIndex >= 0 ? categories[selectedIndex].name : value;

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    listRef.current?.focus({ preventScroll: true });
    const index = selectedIndex >= 0 ? selectedIndex : 0;
    setActiveIndex(index);
    const frame = requestAnimationFrame(() => {
      optionRefs.current[index]?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen, selectedIndex]);

  const open = (index: number) => {
    setActiveIndex(index);
    setIsOpen(true);
  };

  const select = (index: number) => {
    const category = categories[index];
    if (!category) return;
    onChange(category.name);
    setIsOpen(false);
  };

  const focusOption = (index: number) => {
    optionRefs.current[index]?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
  };

  const move = (delta: number) => {
    if (categories.length === 0) return;
    const next = (activeIndex + delta + categories.length) % categories.length;
    setActiveIndex(next);
    focusOption(next);
  };

  const jumpTo = (index: number) => {
    setActiveIndex(index);
    focusOption(index);
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      setIsOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (isOpen) {
        if (event.key === 'ArrowDown') move(1);
        else if (event.key === 'ArrowUp') move(-1);
        else select(activeIndex);
      } else {
        open(event.key === 'ArrowUp' ? Math.max(0, categories.length - 1) : Math.max(0, selectedIndex));
      }
    }
  };

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        move(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        move(-1);
        break;
      case 'Home':
        event.preventDefault();
        jumpTo(0);
        break;
      case 'End':
        event.preventDefault();
        jumpTo(Math.max(0, categories.length - 1));
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        select(activeIndex);
        break;
      case 'Escape':
        event.preventDefault();
        setIsOpen(false);
        break;
      case 'Tab':
        setIsOpen(false);
        break;
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <input type="hidden" name="category" value={value} />
      <button
        type="button"
        aria-label="Category"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => (isOpen ? setIsOpen(false) : open(Math.max(0, selectedIndex)))}
        onKeyDown={handleTriggerKeyDown}
        className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-novaro-silver transition-colors flex items-center justify-between text-left"
      >
        <span className={selectedLabel ? '' : 'text-novaro-muted'}>
          {selectedLabel || 'Select a category'}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 flex-shrink-0 text-novaro-silver transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-activedescendant={categories.length > 0 ? `${listId}-option-${activeIndex}` : undefined}
          onKeyDown={handleListKeyDown}
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-y-auto overscroll-contain rounded-xl border border-novaro-border bg-novaro-black shadow-2xl focus:outline-none"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
        >
          {categories.length === 0 ? (
            <p className="px-3 py-3 text-xs text-novaro-muted">No categories available.</p>
          ) : (
            categories.map((category, index) => {
              const isSelected = category.name === value;
              const isActive = index === activeIndex;
              return (
                <button
                  key={category.id}
                  id={`${listId}-option-${index}`}
                  ref={(node) => {
                    optionRefs.current[index] = node;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => select(index)}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                    isActive ? 'bg-novaro-darkgrey text-white' : 'text-novaro-silver hover:text-white'
                  }`}
                >
                  <span>{category.name}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 flex-shrink-0 text-white" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
