"use client";

import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { cn } from "@/lib/utils";

/** modal={false} avoids body scroll-lock padding that shifts the layout sideways */
const DropdownMenu = ({
  modal = false,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) => (
  <DropdownMenuPrimitive.Root modal={modal} {...props} />
);

const DropdownMenuTrigger = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Trigger
    ref={ref}
    className={cn(
      "dropdown-menu-trigger border-0 bg-transparent shadow-none outline-none ring-0 cursor-pointer",
      "focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0",
      "data-[state=open]:border-0 data-[state=open]:bg-transparent data-[state=open]:shadow-none data-[state=open]:outline-none data-[state=open]:ring-0",
      className,
    )}
    {...props}
  />
));
DropdownMenuTrigger.displayName = DropdownMenuPrimitive.Trigger.displayName;

type MenuVariant = "dark" | "light";

const panelVariants: Record<MenuVariant, string> = {
  dark: "border border-zinc-800/90 bg-zinc-950 text-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.55)] backdrop-blur-md",
  light:
    "border border-zinc-200/90 bg-white/95 text-zinc-900 shadow-[0_12px_40px_-8px_rgba(0,0,0,0.18)] backdrop-blur-xl",
};

const itemVariants: Record<MenuVariant, string> = {
  dark: cn(
    "gap-3 text-sm font-medium text-white/90",
    "hover:text-white focus:text-white",
    "data-[highlighted]:bg-zinc-800/95 data-[highlighted]:text-white",
  ),
  light: cn(
    "gap-3 text-sm font-medium text-zinc-600",
    "hover:text-zinc-900 focus:text-zinc-900",
    "data-[highlighted]:bg-zinc-100/90 data-[highlighted]:text-zinc-900",
  ),
};

type DropdownMenuContentProps = React.ComponentPropsWithoutRef<
  typeof DropdownMenuPrimitive.Content
> & {
  variant?: MenuVariant;
};

const DropdownMenuContent = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Content>,
  DropdownMenuContentProps
>(({ className, sideOffset = 10, variant = "dark", ...props }, ref) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      data-variant={variant}
      className={cn(
        "dropdown-menu-surface z-[80] min-w-[11rem] overflow-hidden rounded-2xl p-2 outline-none",
        panelVariants[variant],
        "origin-top data-[state=closed]:animate-dropdown-out data-[state=open]:animate-dropdown-in",
        className,
      )}
      {...props}
    />
  </DropdownMenuPrimitive.Portal>
));
DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName;

type DropdownMenuItemProps = React.ComponentPropsWithoutRef<
  typeof DropdownMenuPrimitive.Item
> & {
  variant?: MenuVariant;
};

const DropdownMenuItem = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Item>,
  DropdownMenuItemProps
>(({ className, variant = "dark", ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex w-full cursor-pointer select-none items-center rounded-lg border-0 px-3 py-2.5 shadow-none outline-none ring-0 transition-colors duration-150",
      "focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0",
      itemVariants[variant],
      "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
      className,
    )}
    {...props}
  />
));
DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName;

export { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem };
