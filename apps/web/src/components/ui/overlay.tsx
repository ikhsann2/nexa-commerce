"use client";

import { X } from "lucide-react";
import { AlertDialog as Alert, Dialog as DialogPrimitive, DropdownMenu, Popover as PopoverPrimitive } from "radix-ui";
import { useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./button";

const scrim = "fixed inset-0 z-50 bg-navy/45 animate-fade";

interface PanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

function PanelHeader({ title, description }: Pick<PanelProps, "title" | "description">) {
  return (
    <header className="flex items-start justify-between gap-4 border-b px-5 py-4">
      <div className="min-w-0">
        <DialogPrimitive.Title className="text-lg font-semibold tracking-tight">{title}</DialogPrimitive.Title>
        {description ? (
          <DialogPrimitive.Description className="mt-0.5 text-sm text-muted">{description}</DialogPrimitive.Description>
        ) : (
          <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
        )}
      </div>
      <DialogPrimitive.Close className="-m-2 grid size-11 shrink-0 place-items-center rounded-control text-muted hover:bg-sunken hover:text-ink" aria-label="Tutup">
        <X className="size-5" />
      </DialogPrimitive.Close>
    </header>
  );
}

const footerClass = "flex flex-wrap justify-end gap-2 border-t bg-white px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:[&>*]:flex-1";

/** Dialog di tengah layar; di ponsel naik dari bawah agar terjangkau ibu jari. */
export function Dialog({ open, onOpenChange, title, description, children, footer, className }: PanelProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={scrim} />
        <DialogPrimitive.Content
          className={cn(
            "fixed z-50 flex max-h-[92dvh] w-full flex-col bg-white shadow-float",
            "inset-x-0 bottom-0 rounded-t-panel animate-rise",
            "sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-panel sm:animate-pop",
            className,
          )}
        >
          <PanelHeader title={title} description={description} />
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
          {footer && <footer className={cn(footerClass, "sm:rounded-b-panel")}>{footer}</footer>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** Panel samping untuk detail; memenuhi layar di ponsel. */
export function Sheet({ open, onOpenChange, title, description, children, footer, className }: PanelProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={scrim} />
        <DialogPrimitive.Content className={cn("fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-white shadow-float animate-sheet sm:max-w-xl", className)}>
          <PanelHeader title={title} description={description} />
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
          {footer && <footer className={footerClass}>{footer}</footer>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

interface ConfirmProps {
  trigger: ReactNode;
  title: string;
  description: string;
  action: string;
  danger?: boolean;
  onConfirm: () => void;
}

export function Confirm({ trigger, title, description, action, danger, onConfirm }: ConfirmProps) {
  const [open, setOpen] = useState(false);
  return (
    <Alert.Root open={open} onOpenChange={setOpen}>
      <Alert.Trigger asChild>{trigger}</Alert.Trigger>
      <Alert.Portal>
        <Alert.Overlay className={cn(scrim, "z-60")} />
        <Alert.Content className="fixed inset-x-4 bottom-4 z-60 rounded-panel bg-white p-5 shadow-float animate-rise sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-full sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:animate-pop">
          <Alert.Title className="text-lg font-semibold tracking-tight">{title}</Alert.Title>
          <Alert.Description className="mt-1.5 text-sm text-body">{description}</Alert.Description>
          <div className="mt-6 flex justify-end gap-2 max-sm:[&>*]:flex-1">
            <Alert.Cancel asChild>
              <Button>Batal</Button>
            </Alert.Cancel>
            <Alert.Action asChild>
              <Button variant={danger ? "danger" : "primary"} onClick={onConfirm}>{action}</Button>
            </Alert.Action>
          </div>
        </Alert.Content>
      </Alert.Portal>
    </Alert.Root>
  );
}

export function Popover({ trigger, children, className, align = "end", open, onOpenChange }: { trigger: ReactNode; children: ReactNode; className?: string; align?: "start" | "end"; open?: boolean; onOpenChange?: (open: boolean) => void }) {
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content align={align} sideOffset={6} collisionPadding={12} className={cn("z-50 w-80 max-w-[calc(100vw-1.5rem)] rounded-panel bg-white shadow-float animate-pop", className)}>
          {children}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

export function Menu({ trigger, children, align = "end", className }: { trigger: ReactNode; children: ReactNode; align?: "start" | "end"; className?: string }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align={align} sideOffset={6} collisionPadding={12} className={cn("z-50 max-h-[80dvh] min-w-52 overflow-y-auto rounded-panel bg-white p-1 shadow-float animate-pop", className)}>
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

const menuItem = "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-control px-2.5 text-sm outline-none select-none data-[highlighted]:bg-sunken data-[disabled]:opacity-50 md:min-h-9 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted";

export function MenuItem({ className, danger, ...props }: ComponentProps<typeof DropdownMenu.Item> & { danger?: boolean }) {
  return <DropdownMenu.Item className={cn(menuItem, danger && "text-danger-ink [&_svg]:text-danger-ink", className)} {...props} />;
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <DropdownMenu.Label className="px-2.5 pt-2 pb-1 text-xs text-muted">{children}</DropdownMenu.Label>;
}

export const MenuSeparator = () => <DropdownMenu.Separator className="my-1 h-px bg-line" />;
