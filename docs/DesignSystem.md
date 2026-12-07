# Cognexa — Design System

> **Design identity:** Arctic Aurora  
> **Design style:** Soft, friendly, student-focused, minimal  
> **Theme behavior:** System theme by default; user may override with Light or Dark  
> **Version:** 1.0  
> **Status:** Foundational design specification

This document defines the shared visual and interaction language for Cognexa. Implementations should use named design tokens rather than scattered literal values.

## 1. Design Direction

Cognexa should feel like a calm, thoughtful learning companion. The interface is modern and polished, but not neon-heavy, childish, or visually loud.

### Brand color roles
- **Sky Blue:** primary interface actions, active navigation, links, focus emphasis.
- **Mint Teal:** learning progress, completion, and positive feedback.
- **Lavender:** Cognexa AI identity and AI-related accents.
- **Cool neutrals:** page backgrounds, surfaces, borders, and text.
- **Semantic colors:** communicate success, warning, error, and information.

## 2. Theme Behavior

- Initial theme is `system`.
- `system` follows the operating system or browser color preference.
- User-selectable overrides: `light`, `dark`, `system`.
- Persist the user's explicit selection across sessions.
- Theme changes should not cause layout shifts.
- Use semantic tokens in components so theme changes are centralized.

## 3. Color Tokens

### 3.1 Brand palette

| Token | Hex | Role |
|---|---|---|
| `brand.sky.300` | `#7DD3FC` | Light sky blue, secondary highlights |
| `brand.sky.400` | `#60A5FA` | Dark-theme primary accent |
| `brand.sky.500` | `#5B9EF5` | Light-theme primary accent |
| `brand.mint.300` | `#5EEAD4` | Mint accent and positive progress |
| `brand.lavender.300` | `#C4B5FD` | Dark-theme AI accent |
| `brand.lavender.400` | `#A78BFA` | Light-theme AI accent |

### 3.2 Light theme semantic tokens

| Token | Hex | Usage |
|---|---|---|
| `color.bg.canvas` | `#F5F8FC` | Main page background |
| `color.bg.surface` | `#FFFFFF` | Cards, dialogs, panels |
| `color.bg.surface-subtle` | `#EEF3F9` | Subtle inset areas |
| `color.bg.surface-hover` | `#F1F5F9` | Hovered neutral surfaces |
| `color.text.primary` | `#1E293B` | Main content text |
| `color.text.secondary` | `#64748B` | Supporting text |
| `color.text.muted` | `#94A3B8` | Low-emphasis metadata; never for essential content without contrast check |
| `color.text.on-primary` | `#FFFFFF` | Text on primary buttons |
| `color.border.default` | `#E2E8F0` | Standard borders and dividers |
| `color.border.strong` | `#CBD5E1` | Emphasized borders |
| `color.action.primary` | `#5B9EF5` | Primary action background |
| `color.action.primary-hover` | `#4389E8` | Primary action hover |
| `color.action.primary-pressed` | `#3275D2` | Primary action pressed |
| `color.action.primary-text` | `#FFFFFF` | Primary action label |
| `color.action.secondary-bg` | `#E0F2FE` | Secondary action background |
| `color.action.secondary-text` | `#1D4ED8` | Secondary action label |
| `color.focus.ring` | `#2563EB` | Keyboard focus ring |
| `color.ai.accent` | `#A78BFA` | AI accent |
| `color.ai.surface` | `#F3EFFF` | AI message / feature surface |
| `color.ai.text` | `#6D28D9` | AI accent text |
| `color.progress.accent` | `#0D9488` | Progress and completed state |
| `color.progress.surface` | `#CCFBF1` | Progress background |
| `color.progress.text` | `#115E59` | Text on progress surfaces |

### 3.3 Dark theme semantic tokens

| Token | Hex | Usage |
|---|---|---|
| `color.bg.canvas` | `#10141C` | Main page background |
| `color.bg.surface` | `#202A3A` | Cards, dialogs, panels |
| `color.bg.surface-subtle` | `#182230` | Subtle inset areas |
| `color.bg.surface-hover` | `#29374A` | Hovered neutral surfaces |
| `color.text.primary` | `#F1F5F9` | Main content text |
| `color.text.secondary` | `#CBD5E1` | Supporting text |
| `color.text.muted` | `#94A3B8` | Low-emphasis metadata; check contrast |
| `color.text.on-primary` | `#0B1220` | Text on bright primary accent |
| `color.border.default` | `#334155` | Standard borders and dividers |
| `color.border.strong` | `#475569` | Emphasized borders |
| `color.action.primary` | `#60A5FA` | Primary action background |
| `color.action.primary-hover` | `#7DB8FC` | Primary action hover |
| `color.action.primary-pressed` | `#3B82F6` | Primary action pressed |
| `color.action.primary-text` | `#0B1220` | Primary action label |
| `color.action.secondary-bg` | `#263A50` | Secondary action background |
| `color.action.secondary-text` | `#BAE6FD` | Secondary action label |
| `color.focus.ring` | `#7DD3FC` | Keyboard focus ring |
| `color.ai.accent` | `#C4B5FD` | AI accent |
| `color.ai.surface` | `#302747` | AI message / feature surface |
| `color.ai.text` | `#DDD6FE` | AI accent text |
| `color.progress.accent` | `#5EEAD4` | Progress and completed state |
| `color.progress.surface` | `#183B3A` | Progress background |
| `color.progress.text` | `#99F6E4` | Text on progress surfaces |

### 3.4 Semantic status colors

Status colors must be paired with a text label, icon, or other cue. Do not rely on color alone.

| Role | Light foreground | Light surface | Dark foreground | Dark surface |
|---|---|---|---|---|
| Success | `#059669` | `#ECFDF5` | `#34D399` | `#123329` |
| Warning | `#D97706` | `#FFFBEB` | `#FBBF24` | `#3A2D16` |
| Error | `#E11D48` | `#FFF1F2` | `#FB7185` | `#3B1D28` |
| Information | `#2563EB` | `#EFF6FF` | `#60A5FA` | `#1D2D46` |

Status use:
- **Success:** correct answers, completed lessons, successful saves.
- **Warning:** pending attention, approaching deadlines, caution.
- **Error:** validation issues, failed actions, incorrect responses.
- **Information:** tips, neutral notices, contextual guidance.

## 4. Typography

Use a clean, highly legible sans-serif. Preferred stack:

`Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`

| Token | Size | Line height | Weight | Use |
|---|---:|---:|---:|---|
| `type.display` | 32px | 1.2 | 700 | Rare page-level hero |
| `type.h1` | 28px | 1.25 | 700 | Page title |
| `type.h2` | 24px | 1.3 | 650 | Major section |
| `type.h3` | 20px | 1.35 | 600 | Card / subsection heading |
| `type.h4` | 18px | 1.4 | 600 | Small section heading |
| `type.body-lg` | 16px | 1.6 | 400 | Lesson and primary reading |
| `type.body` | 14px | 1.55 | 400 | Default interface text |
| `type.label` | 13px | 1.4 | 500 | Form labels and controls |
| `type.caption` | 12px | 1.45 | 400 | Metadata and helper text |

Rules:
- Use sentence case for headings and buttons.
- Avoid long passages in all caps.
- Keep lesson text comfortably readable; support browser zoom.
- Use tabular numerals for timers, scores, and numeric dashboards where available.
- Code and technical snippets use a readable monospace stack: `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`.

## 5. Spacing and Layout

Use a 4px base spacing scale.

| Token | Value |
|---|---:|
| `space.1` | 4px |
| `space.2` | 8px |
| `space.3` | 12px |
| `space.4` | 16px |
| `space.5` | 20px |
| `space.6` | 24px |
| `space.8` | 32px |
| `space.10` | 40px |
| `space.12` | 48px |
| `space.16` | 64px |

- Use 16–24px padding for typical cards.
- Maintain clear content grouping and consistent page gutters.
- On mobile, reduce outer gutters carefully; do not compress text or controls excessively.
- Prefer flexible layouts and content-driven sizing over fixed heights.

## 6. Shape, Borders, and Elevation

### Radius tokens
| Token | Value | Use |
|---|---:|---|
| `radius.sm` | 6px | Small chips, compact controls |
| `radius.md` | 10px | Inputs, buttons |
| `radius.lg` | 14px | Cards and panels |
| `radius.xl` | 20px | Large feature surfaces |
| `radius.2xl` | 24px | Dialogs / prominent containers |
| `radius.full` | 9999px | Pills, avatars |

### Border
- Standard: 1px solid `color.border.default`.
- Use stronger borders only for emphasis, selected state, or keyboard focus.
- Avoid heavy outlines around every nested element.

### Shadows
Use restrained elevation; the dark theme should rely more on surface contrast than shadows.

| Token | Value |
|---|---|
| `shadow.sm` | `0 1px 2px rgba(15, 23, 42, 0.05)` |
| `shadow.md` | `0 4px 12px rgba(15, 23, 42, 0.08)` |
| `shadow.lg` | `0 12px 28px rgba(15, 23, 42, 0.12)` |

## 7. Component Guidelines

### Buttons
- Primary: solid theme primary accent, clear verb-first label.
- Secondary: subtle surface or brand-tinted background.
- Tertiary / ghost: minimal background; use for low-priority actions.
- Destructive: semantic error styling and explicit label.
- Minimum interactive target: aim for 44×44px on touch devices.
- Provide default, hover, pressed, focus-visible, disabled, and loading states.
- Avoid multiple competing primary buttons within one visual group.

### Cards
- Use surface background and subtle border.
- Cards should communicate hierarchy, not become decorative containers for every element.
- Use consistent padding and radius.
- Make an entire card clickable only when the card has one clear destination; provide focus and hover affordances.

### Inputs
- Labels must remain visible; placeholder text is not a label.
- Include helper text and clear validation feedback where needed.
- Provide focus-visible rings and disabled states.
- Use semantic input types and accessible names.

### Navigation
- Active navigation uses a restrained sky-blue tint plus a non-color cue (e.g. icon, weight, or marker).
- Keep navigation labels stable and clear.
- On mobile, avoid dense sidebars; use responsive navigation patterns.

### AI assistant
- Lavender identifies AI features and messages.
- Use a lightly tinted AI surface with readable text.
- Label AI-generated content clearly.
- Keep AI controls distinct from regular navigation and primary product actions.
- Do not use lavender for all primary actions; preserve its special AI meaning.

### Progress and learning status
- Mint teal is the primary positive progress accent.
- Show textual status or accessible labels with progress visuals.
- Use progress bars only when the quantity or completion meaning is clear.
- Avoid shame-inducing language or punitive visual states.

### Quiz feedback
- Correct / successful feedback uses success tokens and an explanatory message.
- Incorrect feedback uses error tokens carefully and explains the learning opportunity.
- Always include icon or text cues alongside color.

### Dialogs and notifications
- Use dialogs for focused, consequential tasks only.
- Notifications should be brief, clear, and actionable when possible.
- Avoid interrupting learning for low-priority messages.

## 8. Iconography

- Use a consistent line-icon family (Lucide-style).
- Typical interface icons: 18–20px; compact contexts: 16px; prominent feature icons: 24px.
- Use consistent stroke weight.
- Avoid mixing filled, outlined, and decorative icon styles without a deliberate system.
- Icon-only controls require accessible labels and adequate hit areas.

## 9. Motion and Interaction

Cognexa uses minimal, purposeful animation.

| Token | Duration | Use |
|---|---:|---|
| `motion.fast` | 120ms | Hover / press feedback |
| `motion.normal` | 180ms | Small state transitions |
| `motion.slow` | 240ms | Dialog or panel transitions |

Recommended easing: `cubic-bezier(0.2, 0, 0, 1)`.

Allowed patterns:
- Subtle opacity or color transitions.
- Small, restrained elevation changes.
- Progress fill transitions.
- Short fade / slide for dialogs and contextual panels.

Avoid:
- Infinite decorative animation.
- Large bouncing or spring motion.
- Parallax and animated backgrounds.
- Motion that delays access to content.
- Essential information conveyed only through animation.

Respect `prefers-reduced-motion: reduce`; remove or substantially reduce transitions and animation.

## 10. Responsive Behavior

- Design mobile-first and scale up to tablet and desktop.
- Keep content readable and controls comfortably tappable.
- Use responsive layout changes, not merely shrinking desktop UI.
- Avoid horizontal scrolling for primary workflows.
- Ensure AI chat, lessons, quizzes, and navigation remain functional on small screens.
- Breakpoints are implementation choices; keep them centralized and documented.

Suggested baseline breakpoints:
- Small: `< 640px`
- Medium: `640px–1023px`
- Large: `>= 1024px`

## 11. Accessibility Requirements

- Target WCAG 2.2 AA.
- Normal text contrast: at least 4.5:1.
- Large text contrast: at least 3:1.
- UI boundaries and meaningful graphical elements: at least 3:1 where required.
- Provide visible keyboard focus.
- Support keyboard navigation and logical focus order.
- Use semantic HTML and accessible names.
- Never use color as the only status indicator.
- Respect reduced motion.
- Test theme combinations for contrast; do not assume every listed token pair is automatically compliant.
- Support zoom and text resizing without clipping essential content.

## 12. Implementation Conventions

- Store tokens centrally (e.g. CSS custom properties or a typed theme object).
- Components must reference semantic tokens, not hard-coded hex values.
- Keep light and dark token sets together and switch through a theme attribute/class.
- Use token names consistently across frontend modules.
- Feature-specific styles must reuse this system.
- If a new token is needed, add it here with purpose and both theme values when applicable.
- Do not introduce an alternate palette without updating this document and recording rationale.

### Example CSS custom properties

```css
:root,
[data-theme="light"] {
  color-scheme: light;
  --color-bg-canvas: #F5F8FC;
  --color-bg-surface: #FFFFFF;
  --color-text-primary: #1E293B;
  --color-text-secondary: #64748B;
  --color-border-default: #E2E8F0;
  --color-action-primary: #5B9EF5;
  --color-ai-accent: #A78BFA;
  --color-progress-accent: #0D9488;
}

[data-theme="dark"] {
  color-scheme: dark;
  --color-bg-canvas: #10141C;
  --color-bg-surface: #202A3A;
  --color-text-primary: #F1F5F9;
  --color-text-secondary: #CBD5E1;
  --color-border-default: #334155;
  --color-action-primary: #60A5FA;
  --color-ai-accent: #C4B5FD;
  --color-progress-accent: #5EEAD4;
}
```

## 13. Design System Change Process

Before adding or changing a design token:
1. Identify the UI problem the change solves.
2. Check whether an existing token can solve it.
3. Verify Light and Dark theme behavior.
4. Check accessibility and interaction states.
5. Update this document and implementation together.
6. Avoid one-off values unless they are content-specific and documented.

## 14. Relationship to Product Principles

`ProductPrinciple.md` defines **why** Cognexa should behave and feel a certain way.  
`DesignSystem.md` defines **how** those principles are expressed visually and interactively.

Both documents are foundational context and should be consulted before implementing UI features.
