---
name: Vibrant Social
colors:
  surface: '#f9f9ff'
  surface-dim: '#d3daea'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f0f3ff'
  surface-container: '#e7eefe'
  surface-container-high: '#e2e8f8'
  surface-container-highest: '#dce2f3'
  on-surface: '#151c27'
  on-surface-variant: '#574048'
  inverse-surface: '#2a313d'
  inverse-on-surface: '#ebf1ff'
  outline: '#8b7079'
  outline-variant: '#debec8'
  surface-tint: '#b4136d'
  primary: '#b10e6b'
  on-primary: '#ffffff'
  primary-container: '#d23284'
  on-primary-container: '#fffbff'
  inverse-primary: '#ffb0cd'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#136b00'
  on-tertiary: '#ffffff'
  tertiary-container: '#1b8700'
  on-tertiary-container: '#f8ffef'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffd9e4'
  primary-fixed-dim: '#ffb0cd'
  on-primary-fixed: '#3e0022'
  on-primary-fixed-variant: '#8c0053'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#84fd64'
  tertiary-fixed-dim: '#68e04b'
  on-tertiary-fixed: '#022100'
  on-tertiary-fixed-variant: '#0d5300'
  background: '#f9f9ff'
  on-background: '#151c27'
  surface-variant: '#dce2f3'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '700'
    lineHeight: '1.2'
  subheading:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
    letterSpacing: -0.01em
  body:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  caption:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: '1.4'
    letterSpacing: 0.01em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  container-margin: 20px
  gutter: 16px
---

## Brand & Style
The design system focuses on a high-energy, social-first atmosphere tailored for invitation and connection. The style is a blend of **Modern Corporate** efficiency and **Vibrant/Bold** accents. It prioritizes clarity and immediate call-to-action, using generous whitespace to allow colorful event imagery and social avatars to stand out. The emotional goal is to feel inviting, reliable, and celebratory—moving away from clinical interfaces toward something that feels like the start of an event.

## Colors
The palette is dominated by a signature Pink (#EC4899) used for primary actions, brand moments, and interactive states to drive excitement. Success states and secondary confirmations utilize a crisp Green (#10B981). The neutral scale leans toward a cool Gray to maintain a clean, "app-first" feel.

- **Primary (Pink):** Main buttons, active navigation states, and progress indicators.
- **Secondary (Green):** Success messages, RSVP "Yes" confirmations, and positive growth indicators.
- **Neutral (Gray Scale):** #111827 for headings, #4B5563 for body text, and #F3F4F6 for secondary surfaces.

## Typography
This design system utilizes **Inter** exclusively to ensure maximum legibility and a systematic, modern appearance. 
- **Headlines:** Set with tight letter-spacing and heavy weights to create a strong visual anchor for event titles.
- **Body Text:** Optimized for readability with a standard 1.5 line height.
- **Captions:** Used for timestamps, metadata, and secondary label information.

## Layout & Spacing
The layout follows a **fluid grid** model optimized for mobile-first consumption. 
- **Mobile:** A single-column layout with 20px side margins. 
- **Rhythm:** Spacing follows a 4px baseline grid. Elements within a component (like an icon and text) use 8px (xs) or 12px (sm) gaps, while distinct sections use 24px (lg) or 32px (xl) padding.
- **Grid:** Use a 4-column grid for mobile and 12-column for desktop/web views, with 16px gutters to maintain breathing room between cards and images.

## Elevation & Depth
Depth is created through **ambient shadows** and **tonal layering**. Surfaces should feel like they are floating slightly above the background to signify interactivity.
- **Level 1 (Cards/Inputs):** Low-opacity (4-8%) shadow with a 4px-8px blur radius. No harsh borders.
- **Level 2 (Modals/Floating Action Buttons):** 12% opacity shadow with a 16px blur, creating a distinct lift from the main content.
- **Tonal Depth:** Backgrounds use #F9FAFB, while interactive cards use #FFFFFF to create a subtle "stack" effect without needing heavy outlines.

## Shapes
The shape language is friendly and approachable. 
- **Standard Elements:** Buttons, input fields, and small cards use a **12px** (0.75rem) radius.
- **Large Containers:** Content blocks and event cards use a **16px** (1rem) radius to feel substantial and modern.
- **Avatars:** Always circular to distinguish people from objects/events.

## Components
- **Buttons:** Primary buttons use the Pink (#EC4899) fill with white text. Height should be 48px or 56px for mobile accessibility. Secondary buttons use a light gray or ghost style.
- **Inputs:** Clean, white backgrounds with a 1px border (#E5E7EB) that shifts to Pink (#EC4899) on focus.
- **Cards:** White surfaces with a 16px corner radius and a Level 1 shadow. Content should have 16px internal padding.
- **Mobile Tab Bar:** A fixed bottom navigation with a frosted glass (Backdrop Blur) or solid white background. Icons use #6B7280 when inactive and the primary Pink when active, paired with a small dot indicator.
- **Chips/Badges:** Used for event categories (e.g., "Party", "Dinner"). Rounded-full (pill-shaped) with a light tinted background of the primary or secondary color and darker text for contrast.
- **Lists:** Clean dividers (#F3F4F6) only between items; no outer borders on list containers.