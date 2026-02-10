export interface MetricColumn {
  /** Lookup key in variant stats */
  key: string;
  /** Display label, e.g. "BA", "SS2", "BPP" */
  label: string;
  /** Sort direction: 'asc' = lower is better, 'desc' = higher is better */
  direction: 'asc' | 'desc';
  /** Custom formatter for display */
  format?: (v: number) => string;
}

export interface ImageVariant {
  /** Variant name, e.g. "zq-best", "original" */
  name: string;
  /** Image URL */
  url: string;
  /** Optional note, e.g. "spd1 q100 d0.5" */
  note?: string;
  /** Optional stats for metrics table */
  stats?: Record<string, number>;
}

export interface CompareImage {
  /** Image name for display */
  name: string;
  /** Corpus/category for filtering */
  group?: string;
  /** Image width in pixels */
  width: number;
  /** Image height in pixels */
  height: number;
  /** Variants to compare. First variant named "original" is used as the base. */
  variants: ImageVariant[];
}

export interface DirectionNav {
  /** Button label, e.g. "BPP+", "BETTER" */
  label: string;
  /** Whether this direction is navigable */
  enabled: boolean;
  /** Callback invoked on navigation */
  go: () => void;
}

export interface DirectionalConfig {
  left?: DirectionNav;
  right?: DirectionNav;
  up?: DirectionNav;
  down?: DirectionNav;
}

export interface ImageNavCallbacks {
  /** Navigate to previous image. Return null if at start. */
  next?: () => CompareImage | Promise<CompareImage> | null;
  /** Navigate to next image. Return null if at end. */
  prev?: () => CompareImage | Promise<CompareImage> | null;
  /** Navigate to random image. */
  random?: () => CompareImage | Promise<CompareImage>;
  /** Position label, e.g. "3/70" */
  positionLabel?: string;
}

export interface KeyBinding {
  /** KeyboardEvent.key value */
  key: string;
  /** Optional modifier key */
  modifier?: 'shift' | 'ctrl' | 'alt' | 'meta';
  /** Action name. Built-in actions are handled internally; unknown actions emit 'shortcut' event. */
  action: string;
  /** Description for keyboard legend */
  description: string;
}

export interface AggregateStat {
  /** Variant name */
  name: string;
  /** Pre-computed aggregate stats */
  stats: Record<string, number>;
}

export interface ImageCompareConfig {
  /** Optional title for the header bar */
  title?: string;

  // ---- Data (one of these required) ----

  /** List of images for list-based navigation */
  images?: CompareImage[];
  /** Callback-based navigation */
  imageNav?: ImageNavCallbacks;
  /** Current image (required for callback mode, auto-set in list mode) */
  current?: CompareImage;

  // ---- Display mode ----

  /** 'slider' (default) or 'directional' */
  mode?: 'slider' | 'directional';
  /** Direction arrows config (directional mode only) */
  directions?: DirectionalConfig;

  // ---- Metrics ----

  /** Column definitions for the metrics table. Omit for no table. */
  columns?: MetricColumn[];
  /** Pre-computed aggregate stats. If omitted, computed from images. */
  aggregates?: AggregateStat[];

  // ---- Keyboard ----

  /** Custom key bindings, merged with defaults */
  keys?: KeyBinding[];
  /** Show keyboard legend bar. Default: true */
  showKeyLegend?: boolean;

  // ---- Appearance ----

  /** Show group filter bar. Auto-detected if >1 group. */
  showGroupFilter?: boolean;
  /** Initial zoom level. Default: 'fit' */
  initialZoom?: 'fit' | 'native' | '2x' | '3x' | '4x';
  /** Initial slider position 0-100. Default: 20 */
  initialSliderPct?: number;
  /** CSS custom property overrides */
  theme?: Record<string, string>;
}

// ---- Event details ----

export interface ImageChangeDetail {
  index: number;
  image: CompareImage;
}

export interface VariantChangeDetail {
  selected: number[];
  locked: number[];
  names: string[];
}

export interface ZoomChangeDetail {
  mode: string;
  scale: number | null;
}

export interface ModeChangeDetail {
  mode: string;
}

export interface ShortcutDetail {
  action: string;
  key: string;
}

// ---- Element ----

export declare class ImageCompareElement extends HTMLElement {
  /** Set the full configuration */
  config: ImageCompareConfig;

  /** Update the current image (for callback mode) */
  currentImage: CompareImage;

  /** Update directional navigation config */
  directions: DirectionalConfig;

  /** Navigate to image by index (list mode) */
  goToImage(index: number): void;

  /** Select variants for left/right comparison (choice indices) */
  selectVariants(left: number, right: number): void;

  /** Set zoom level programmatically */
  setZoom(level: 'fit' | 'native' | '2x' | '3x' | '4x'): void;

  // Events
  addEventListener(type: 'image-change', listener: (e: CustomEvent<ImageChangeDetail>) => void): void;
  addEventListener(type: 'variant-change', listener: (e: CustomEvent<VariantChangeDetail>) => void): void;
  addEventListener(type: 'zoom-change', listener: (e: CustomEvent<ZoomChangeDetail>) => void): void;
  addEventListener(type: 'mode-change', listener: (e: CustomEvent<ModeChangeDetail>) => void): void;
  addEventListener(type: 'shortcut', listener: (e: CustomEvent<ShortcutDetail>) => void): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'image-compare': ImageCompareElement;
  }
}
