import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { playUiSound, type SoundEffectKind } from '@/lib/sound';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(41,41,35,0.08)] hover:-translate-y-[1px] hover:brightness-95',
        secondary:
          'bg-success/25 text-foreground border border-success/40 hover:-translate-y-[1px] hover:bg-success/35',
        outline:
          'border border-border bg-card text-foreground hover:-translate-y-[1px] hover:border-primary/45 hover:bg-accent/70',
        destructive:
          'bg-destructive/90 text-destructive-foreground hover:-translate-y-[1px] hover:bg-destructive',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 px-3 text-xs',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  readonly asChild?: boolean;
  readonly sound?: SoundEffectKind | false;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  sound = 'click',
  onClick,
  ...props
}: ButtonProps): React.JSX.Element {
  const Comp = asChild ? Slot : 'button';

  function handleClick(event: React.MouseEvent<HTMLButtonElement>): void {
    if (sound !== false) {
      playUiSound(sound);
    }
    onClick?.(event);
  }

  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      onClick={handleClick}
      {...props}
    />
  );
}
