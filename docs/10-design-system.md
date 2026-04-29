# Design System

## Overview
Custom CSS design system defined in `src/app/globals.css`. Uses CSS custom properties (design tokens) with Tailwind CSS v4 for resets and utilities. No component library (no shadcn, no MUI). All UI is built from the tokens and utility classes below.

## Design tokens (CSS variables)

### Colors
```css
--c-blue:     #0077FF   /* primary action, links */
--c-blue-12:  rgba(0,119,255,0.12)
--c-green:    #00CC52   /* success, pass */
--c-orange:   #FF8800   /* warning, partial */
--c-red:      #FF4400   /* error, fail */
--c-g8:       #141414   /* near-black text */
--c-g48:      #7A7A7A   /* muted text */
--c-g80:      #CCCCCC   /* borders, disabled */
--c-g96:      #F5F5F5   /* subtle backgrounds */
```

### Track colors
```css
/* API */   #0077FF  bg: rgba(0,119,255,0.12)
/* gRPC */  #AA43C4  bg: rgba(170,67,196,0.12)
/* Mobile */ #00CC52 bg: rgba(0,204,82,0.12)
/* Web */   #E0A500  bg: rgba(224,165,0,0.14)
```

### Backgrounds
```css
--bg-app:     #F0F2F5   /* page background */
--bg-divider: #E8E8E8   /* separator lines */
```

## Typography classes
| Class | Usage |
|---|---|
| `.t-h1` | Large headings |
| `.t-h2` | Section headings |
| `.t-balance` | Centered hero text, `text-wrap: balance` |
| `.t-body1` | Regular body text |
| `.t-body1-m` | Body text, medium weight |
| `.t-body2` | Small body text |
| `.t-menu` | Navigation labels, uppercase, tracking |
| `.muted` | Applies `color: var(--c-g48)` |

## Component classes

### Layout
```css
.sidebar   /* sticky left nav: position:sticky; top:0; height:100vh; overflow-y:auto */
.topbar    /* sticky page header: position:sticky; top:0; z-index:10 */
.card      /* white rounded panel: background:#fff; border-radius:16px; box-shadow:... */
.card-flat /* card without shadow, with border */
```

Admin layout requires:
```tsx
/* outer */ display:flex; height:100vh; overflow:hidden
/* main  */ flex:1; display:flex; flex-direction:column; overflow:auto
```
This is what makes the sidebar and topbar sticky while main content scrolls.

### Buttons
```css
.btn          /* base: height 38px, border-radius 10px, flex center */
.btn-primary  /* blue fill, white text */
.btn-secondary /* white fill, gray border */
.btn-danger   /* red fill, white text */
.btn-lg       /* larger: height 48px, font-size 16px */
```

### Forms
```css
.input   /* text input: border 1.5px solid --c-g80, border-radius 10px, focus: blue border */
.toggle  /* iOS-style switch: hidden checkbox + label pseudo-element */
```

### Labels & Status
```css
.chip          /* base pill: padding 4px 10px, border-radius 6px, font-size 12px */
.chip-green    /* green bg + text */
.chip-blue     /* blue bg + text */
.chip-orange   /* orange bg + text */
.chip-red      /* red bg + text */
```

### Tables
```css
.tbl         /* full-width table, border-collapse */
.tbl th      /* gray bg (#F5F5F5), 12px uppercase, sticky top */
.tbl td      /* 14px, padding 12px 16px, border-bottom */
.tbl tr:hover /* subtle gray highlight */
```

### Avatar
```css
.avatar  /* 32×32 circle, bg gradient, white initials, font-size 13px */
```

## Icon component (`src/components/ui/Icon.tsx`)
SVG icon sprite. Usage:
```tsx
<Icon name="arrow-left" size={18} color="var(--c-g48)" />
```

Available icon names: `arrow-left`, `arrow-right`, `check`, `check-circle`, `clock`, `list`, `logout`, `mouse`, `play`, `refresh`, `settings`, `users`, `x`, `plus`, `edit`, `trash`, `copy`, `flag`, `skip-forward`.

## Logo component (`src/components/ui/Logo.tsx`)
Renders the Coin Assessment logo mark + wordmark. No props.

## Adding new UI
1. Use existing tokens — do not hardcode hex colors
2. Use existing `.btn`, `.chip`, `.card` classes before writing new CSS
3. Keep inline styles for layout/spacing, use classes for reusable visual patterns
4. Do not introduce Tailwind utility classes for anything covered by the design system classes above
