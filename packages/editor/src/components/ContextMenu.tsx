import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface MenuItem {
  label: string;
  onClick?: () => void;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  separator?: boolean;
}

export interface MenuState {
  x: number;
  y: number;
  items: MenuItem[];
}

/**
 * Right-click menu. Rendered at a fixed viewport position, clamped to stay
 * on screen; closes on any click, Escape, scroll, or window blur.
 */
export default function ContextMenu({ menu, onClose }: { menu: MenuState; onClose(): void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: menu.x, y: menu.y });

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    setPos({
      x: Math.min(menu.x, window.innerWidth - rect.width - 8),
      y: Math.min(menu.y, window.innerHeight - rect.height - 8),
    });
  }, [menu]);

  useEffect(() => {
    const close = () => onClose();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    // Defer so the opening right-click itself doesn't immediately close it.
    const id = setTimeout(() => {
      window.addEventListener('mousedown', close);
      window.addEventListener('blur', close);
      window.addEventListener('keydown', onKey, true);
      window.addEventListener('wheel', close, { passive: true });
    });
    return () => {
      clearTimeout(id);
      window.removeEventListener('mousedown', close);
      window.removeEventListener('blur', close);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('wheel', close);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      data-testid="context-menu"
      className="fixed z-50 min-w-44 rounded-ui border border-ui-border bg-ui-panel py-1 shadow-ui-pop"
      style={{ left: pos.x, top: pos.y }}
      onMouseDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {menu.items.map((item, i) =>
        item.separator ? (
          <div key={i} className="my-1 h-px bg-ui-border" />
        ) : (
          <button
            key={i}
            data-testid={`menu-${item.label}`}
            disabled={item.disabled}
            className={`flex w-full items-center justify-between gap-4 px-3 py-1.5 text-left text-xs ${
              item.disabled
                ? 'cursor-default text-ui-text-dim/50'
                : item.danger
                  ? 'text-ui-danger hover:bg-ui-danger/10'
                  : 'text-ui-text hover:bg-ui-accent-soft/40'
            }`}
            onClick={() => {
              onClose();
              item.onClick?.();
            }}
          >
            <span>{item.label}</span>
            {item.shortcut && <span className="text-[10px] text-ui-text-dim">{item.shortcut}</span>}
          </button>
        ),
      )}
    </div>
  );
}
