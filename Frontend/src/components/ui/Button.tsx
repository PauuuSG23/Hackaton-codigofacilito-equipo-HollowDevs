import { Loader2, type LucideIcon } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '../../utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'soft' | 'danger' | 'danger-outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all duration-150 ' +
  'disabled:opacity-55 disabled:shadow-none disabled:pointer-events-none active:scale-[0.98]';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-grad-primary text-primary-fg shadow-button hover:brightness-110 hover:-translate-y-px active:translate-y-0 active:brightness-95',
  secondary:
    'border border-line-strong bg-surface text-accent shadow-soft hover:border-primary hover:bg-lavender-light active:bg-lavender',
  soft: 'bg-lavender text-accent hover:bg-lavender/70 active:bg-lavender',
  ghost: 'text-ink hover:bg-lavender-light active:bg-lavender',
  danger: 'bg-danger text-white dark:text-[#1E1B4B] shadow-soft hover:brightness-110 active:brightness-95',
  'danger-outline': 'border border-danger/40 bg-surface text-danger hover:bg-danger-bg active:bg-danger-bg',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] rounded-xl px-3.5 text-sm',
  md: 'min-h-[48px] rounded-2xl px-5 text-base',
  lg: 'min-h-[56px] rounded-2xl px-7 text-lg',
};

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  loading?: boolean;
  loadingText?: string;
  fullWidth?: boolean;
  children?: ReactNode;
}

export type ButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement>;

export const buttonClasses = (variant: ButtonVariant = 'primary', size: ButtonSize = 'md', fullWidth?: boolean, extra?: string) =>
  cn(base, variants[variant], sizes[size], fullWidth && 'w-full', extra);

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon: Icon, iconRight: IconRight, loading, loadingText, fullWidth, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  const iconSize = size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses(variant, size, fullWidth, className)}
      {...rest}
    >
      {loading ? <Loader2 className={cn(iconSize, 'animate-spin')} aria-hidden /> : Icon && <Icon className={iconSize} aria-hidden />}
      {loading && loadingText ? loadingText : children}
      {!loading && IconRight && <IconRight className={iconSize} aria-hidden />}
    </button>
  );
});

type ButtonLinkProps = CommonProps & LinkProps;

export function ButtonLink({ variant = 'primary', size = 'md', icon: Icon, iconRight: IconRight, fullWidth, className, children, ...rest }: ButtonLinkProps) {
  const iconSize = size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';
  return (
    <Link className={buttonClasses(variant, size, fullWidth, className)} {...rest}>
      {Icon && <Icon className={iconSize} aria-hidden />}
      {children}
      {IconRight && <IconRight className={iconSize} aria-hidden />}
    </Link>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  label: string;
  variant?: 'ghost' | 'soft' | 'secondary' | 'primary';
  size?: 'md' | 'lg';
  pressed?: boolean;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon: Icon, label, variant = 'ghost', size = 'md', pressed, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={cn(
        'inline-grid shrink-0 place-items-center transition-all duration-150 active:scale-95 disabled:opacity-50 disabled:pointer-events-none',
        size === 'lg' ? 'h-14 w-14 rounded-2xl' : 'h-11 w-11 rounded-xl',
        variant === 'ghost' && 'text-accent hover:bg-lavender-light',
        variant === 'soft' && 'bg-lavender text-accent hover:bg-lavender/70',
        variant === 'secondary' && 'border border-line-strong bg-surface text-accent shadow-soft hover:border-primary',
        variant === 'primary' && 'bg-grad-primary text-primary-fg shadow-button hover:brightness-110',
        className,
      )}
      {...rest}
    >
      <Icon className={size === 'lg' ? 'h-6 w-6' : 'h-5 w-5'} aria-hidden />
    </button>
  );
});
