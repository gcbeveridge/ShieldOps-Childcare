# ShieldOps-Children Design Guidelines

## Design Approach: Enterprise System with Human Touch

**Selected Framework**: Material Design principles adapted for high-stakes enterprise context  
**Rationale**: Information-dense compliance platform requiring clarity, calm, and trustworthiness under stress

**Core Principles**:
- Calm authority: Professional without clinical coldness
- Progressive disclosure: Show critical info first, details on demand
- Spatial clarity: Generous breathing room between dense information blocks
- Predictable patterns: Consistent interactions reduce cognitive load

---

## Typography System

**Font Stack**: Inter (via Google Fonts CDN)
- Primary interface font with excellent readability at small sizes
- Single family, multiple weights for hierarchy

**Hierarchy**:
- Page Titles: text-3xl font-semibold
- Section Headers: text-xl font-semibold
- Card/Module Titles: text-base font-semibold
- Body Text: text-sm font-normal
- Meta/Helper Text: text-xs font-normal text-gray-600
- Critical Alerts: text-sm font-semibold

**Line Height**: Relaxed (leading-relaxed) for all body text to reduce stress

---

## Layout System

**Spacing Primitives**: Tailwind units of **2, 4, 6, 8, 12, 16**
- Component padding: p-4, p-6
- Section spacing: mb-8, mb-12
- Card gaps: gap-6, gap-8
- Dense data: gap-2, gap-4

**Container Strategy**:
- Dashboard shell: max-w-full with sidebar
- Content areas: max-w-7xl mx-auto px-6
- Forms: max-w-2xl for optimal focus
- Data tables: full-width within container

**Grid Patterns**:
- Dashboard cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Stat displays: grid-cols-2 md:grid-cols-4
- Forms: Single column with grouped sections

---

## Component Library

### Navigation
**Sidebar Navigation** (Desktop):
- Persistent left sidebar (w-64)
- Organization/Site selector at top
- Grouped menu items by domain (Children, Incidents, Policies)
- Role-appropriate visibility
- Active state with subtle left border accent

**Mobile**: Collapsible hamburger menu

### Dashboard Cards
- Rounded corners: rounded-lg
- Shadow: shadow-sm with hover:shadow-md
- Padding: p-6
- Header with icon + title + action button
- Body with key metrics or recent items
- Footer with "View all" link

### Data Tables
- Sticky headers for long lists
- Alternating row backgrounds for scannability
- Actions column (right-aligned)
- Sortable columns with icons
- Pagination at bottom
- Empty states with helpful guidance

### Forms
**Structure**:
- Clear section grouping with dividers
- Label above input (not inline)
- Helper text below inputs (text-xs)
- Required field indicators (*)
- Inline validation with icons

**Input Types**:
- Text inputs: h-10 px-3 rounded-md border
- Textareas: p-3 rounded-md border min-h-24
- Selects: Custom styled dropdowns
- Date/time pickers: Native with enhancement
- File uploads: Drag-drop zones

### Incident Management
**Incident Cards**:
- Severity indicator (left border)
- Timestamp, child name, type
- Expandable details
- Parent notification status badge
- Acknowledgment tracking timeline

**Parent Acknowledgment Panel**:
- Immutable message snapshot display
- Delivery method badges
- Acknowledgment status with timestamp
- Signature/confirmation display
- Export button (top-right)

### Evidence Timeline
- Vertical timeline with connecting line
- Event cards with timestamp
- Document thumbnails
- User attribution
- Filterable by date range and event type

### AI Assistant "Shieldy" (Placeholder)
- Floating action button (bottom-right)
- Slide-out panel (w-96)
- Chat-style interface with authority hierarchy context
- Disclaimer banner at top
- Suggested questions based on current page

### Alerts & Notifications
**Types**:
- Success: Subtle with checkmark icon
- Error: Prominent with clear action steps
- Warning: Medium emphasis with caution icon
- Info: Low emphasis, dismissible

**Placement**: Toast notifications (top-right), inline for form validation

### Modals
- Centered overlay with backdrop blur
- Max width based on content: max-w-lg, max-w-2xl, max-w-4xl
- Header with title + close button
- Body with appropriate padding
- Footer with aligned actions (Cancel left, Primary right)

---

## Icons
**Library**: Heroicons (via CDN)
- Outline style for navigation and secondary actions
- Solid style for active states and emphasis
- Size: Most icons at w-5 h-5, navigation w-6 h-6

---

## Interaction Patterns

**Loading States**:
- Skeleton screens for tables and cards
- Spinner for actions (button loading)
- Progress bars for multi-step processes

**Empty States**:
- Centered with illustration icon
- Clear message
- Primary action to resolve

**Progressive Disclosure**:
- Collapsible sections for detailed forms
- "Show more" links for long content
- Expandable table rows for details

---

## Responsive Strategy

**Breakpoints**:
- Mobile: Base (< 768px) - Stack everything
- Tablet: md (768px+) - 2-column layouts
- Desktop: lg (1024px+) - Full sidebar + multi-column
- Wide: xl (1280px+) - Maximum density

**Mobile Adaptations**:
- Sidebar becomes bottom nav or hamburger
- Cards stack vertically
- Tables convert to stacked cards
- Reduce padding: p-4 becomes p-3

---

## Accessibility
- ARIA labels on all interactive elements
- Keyboard navigation for all workflows
- Focus indicators (ring-2 ring-offset-2)
- Sufficient contrast ratios
- Screen reader announcements for dynamic updates

---

## Images
**No hero images** - This is an enterprise application dashboard. Focus on data visualization, icons, and functional UI elements. Profile avatars and document thumbnails where appropriate.