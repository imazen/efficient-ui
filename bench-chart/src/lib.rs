//! Zero-dependency SVG line chart generator for benchmark visualization.
//!
//! Produces self-contained SVG strings with auto-scaled axes, grid lines,
//! polyline series with circle markers, and a legend. Supports light/dark
//! mode via CSS media queries.
//!
//! # Example
//!
//! ```
//! use bench_chart::{Chart, Series, Point};
//!
//! let svg = Chart::new("Quality vs Size")
//!     .x_label("Bits per Pixel")
//!     .y_label("SSIMULACRA2")
//!     .series(Series::new("mozjpeg", bench_chart::colors::RED)
//!         .point(0.5, 70.0)
//!         .point(0.8, 80.0)
//!         .point(1.5, 90.0))
//!     .series(Series::new("jpegli", bench_chart::colors::BLUE)
//!         .point(0.45, 72.0)
//!         .point(0.75, 82.0))
//!     .render_svg();
//!
//! assert!(svg.contains("<svg"));
//! ```

#![no_std]
#![forbid(unsafe_code)]

extern crate alloc;

use alloc::format;
use alloc::string::String;
use alloc::vec::Vec;
use core::fmt::Write;

/// A data point in a chart series.
#[derive(Debug, Clone)]
pub struct Point {
    pub x: f64,
    pub y: f64,
    pub label: Option<String>,
}

/// A named data series with a color and points.
#[derive(Debug, Clone)]
pub struct Series {
    pub name: String,
    pub color: String,
    pub points: Vec<Point>,
}

impl Series {
    /// Create a new series with the given name and CSS color.
    #[must_use]
    pub fn new(name: impl Into<String>, color: impl Into<String>) -> Self {
        Self {
            name: name.into(),
            color: color.into(),
            points: Vec::new(),
        }
    }

    /// Add a single data point.
    #[must_use]
    pub fn point(mut self, x: f64, y: f64) -> Self {
        self.points.push(Point { x, y, label: None });
        self
    }

    /// Add a labeled data point.
    #[must_use]
    pub fn labeled_point(mut self, x: f64, y: f64, label: impl Into<String>) -> Self {
        self.points.push(Point {
            x,
            y,
            label: Some(label.into()),
        });
        self
    }

    /// Add multiple points from an iterator of `(x, y)` pairs.
    #[must_use]
    pub fn points(mut self, pts: impl IntoIterator<Item = (f64, f64)>) -> Self {
        self.points
            .extend(pts.into_iter().map(|(x, y)| Point { x, y, label: None }));
        self
    }
}

/// SVG line chart with builder API.
///
/// Renders auto-scaled axes, grid lines, polyline series with circle markers,
/// and a legend. Supports CSS light/dark mode.
#[derive(Debug, Clone)]
pub struct Chart {
    pub title: String,
    pub x_label: String,
    pub y_label: String,
    pub series: Vec<Series>,
    pub lower_is_better: bool,
    pub width: u32,
    pub height: u32,
}

impl Default for Chart {
    fn default() -> Self {
        Self {
            title: String::new(),
            x_label: String::new(),
            y_label: String::new(),
            series: Vec::new(),
            lower_is_better: false,
            width: 800,
            height: 500,
        }
    }
}

impl Chart {
    /// Create a new chart with the given title.
    #[must_use]
    pub fn new(title: impl Into<String>) -> Self {
        Self {
            title: title.into(),
            ..Default::default()
        }
    }

    /// Set the X-axis label.
    #[must_use]
    pub fn x_label(mut self, label: impl Into<String>) -> Self {
        self.x_label = label.into();
        self
    }

    /// Set the Y-axis label.
    #[must_use]
    pub fn y_label(mut self, label: impl Into<String>) -> Self {
        self.y_label = label.into();
        self
    }

    /// Set whether lower Y values are better (inverts Y-axis direction).
    #[must_use]
    pub fn lower_is_better(mut self, v: bool) -> Self {
        self.lower_is_better = v;
        self
    }

    /// Set chart dimensions in pixels.
    #[must_use]
    pub fn size(mut self, width: u32, height: u32) -> Self {
        self.width = width;
        self.height = height;
        self
    }

    /// Add a data series.
    #[must_use]
    pub fn series(mut self, s: Series) -> Self {
        self.series.push(s);
        self
    }

    /// Render the chart to an SVG string.
    #[must_use]
    pub fn render_svg(&self) -> String {
        let non_empty: Vec<&Series> = self
            .series
            .iter()
            .filter(|s| !s.points.is_empty())
            .collect();

        if non_empty.is_empty() {
            return self.render_empty();
        }

        let (x_min, x_max, y_min, y_max) = compute_bounds(&non_empty);
        let bounds = Bounds {
            x_min,
            x_max,
            y_min,
            y_max,
            lower_is_better: self.lower_is_better,
        };

        let mut svg = String::with_capacity(4096);
        let layout = Layout::new(self.width, self.height);

        write_header(&mut svg, self.width, self.height);
        write_style(&mut svg);
        write_background(&mut svg, self.width, self.height);
        write_title(&mut svg, &self.title, self.width);
        write_grid(&mut svg, &layout, &bounds);
        write_axes(&mut svg, &layout);
        write_tick_labels(&mut svg, &layout, &bounds);
        write_axis_labels(&mut svg, &layout, &self.x_label, &self.y_label);

        for s in &non_empty {
            write_series(&mut svg, &layout, s, &bounds);
        }

        write_legend(&mut svg, &layout, &non_empty);

        svg.push_str("</svg>\n");
        svg
    }

    fn render_empty(&self) -> String {
        let mut svg = String::with_capacity(512);
        write_header(&mut svg, self.width, self.height);
        write_style(&mut svg);
        write_background(&mut svg, self.width, self.height);
        let _ = writeln!(
            svg,
            r#"<text x="{:.1}" y="{:.1}" text-anchor="middle" class="tick-label">No data available</text>"#,
            f64::from(self.width) / 2.0,
            f64::from(self.height) / 2.0,
        );
        svg.push_str("</svg>\n");
        svg
    }
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

struct Layout {
    margin_top: f64,
    margin_left: f64,
    plot_width: f64,
    plot_height: f64,
    height: f64,
}

/// Axis bounds for X and Y with lower_is_better flag.
struct Bounds {
    x_min: f64,
    x_max: f64,
    y_min: f64,
    y_max: f64,
    lower_is_better: bool,
}

impl Layout {
    fn new(width: u32, height: u32) -> Self {
        let w = f64::from(width);
        let h = f64::from(height);
        let margin_top = 50.0;
        let margin_right = 140.0;
        let margin_bottom = 70.0;
        let margin_left = 90.0;
        Self {
            margin_top,
            margin_left,
            plot_width: w - margin_left - margin_right,
            plot_height: h - margin_top - margin_bottom,
            height: h,
        }
    }

    fn map_x(&self, x: f64, b: &Bounds) -> f64 {
        let t = (x - b.x_min) / (b.x_max - b.x_min);
        self.margin_left + t * self.plot_width
    }

    fn map_y(&self, y: f64, b: &Bounds) -> f64 {
        let t = (y - b.y_min) / (b.y_max - b.y_min);
        if b.lower_is_better {
            self.margin_top + t * self.plot_height
        } else {
            self.margin_top + (1.0 - t) * self.plot_height
        }
    }
}

// ---------------------------------------------------------------------------
// Bounds computation
// ---------------------------------------------------------------------------

fn compute_bounds(series: &[&Series]) -> (f64, f64, f64, f64) {
    let mut x_min = f64::INFINITY;
    let mut x_max = f64::NEG_INFINITY;
    let mut y_min = f64::INFINITY;
    let mut y_max = f64::NEG_INFINITY;

    for s in series {
        for p in &s.points {
            x_min = x_min.min(p.x);
            x_max = x_max.max(p.x);
            y_min = y_min.min(p.y);
            y_max = y_max.max(p.y);
        }
    }

    // 5% padding
    let x_pad = (x_max - x_min) * 0.05;
    let y_pad = (y_max - y_min) * 0.05;

    (
        (x_min - x_pad).max(0.0),
        x_max + x_pad,
        y_min - y_pad,
        y_max + y_pad,
    )
}

// ---------------------------------------------------------------------------
// SVG building blocks
// ---------------------------------------------------------------------------

fn write_header(svg: &mut String, width: u32, height: u32) {
    let _ = writeln!(
        svg,
        r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}">"#,
    );
}

fn write_style(svg: &mut String) {
    svg.push_str(
        r#"<style>
  :root {
    --bg-color: #ffffff;
    --text-color: #1a1a1a;
    --grid-color: #e0e0e0;
    --axis-color: #333333;
    --legend-bg: #ffffff;
    --legend-border: #cccccc;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg-color: #1a1a1a;
      --text-color: #e0e0e0;
      --grid-color: #404040;
      --axis-color: #b0b0b0;
      --legend-bg: #2a2a2a;
      --legend-border: #505050;
    }
  }
  .background { fill: var(--bg-color); }
  .title { font: bold 16px system-ui, sans-serif; fill: var(--text-color); }
  .axis-label { font: 13px system-ui, sans-serif; fill: var(--text-color); }
  .tick-label { font: 11px system-ui, sans-serif; fill: var(--text-color); }
  .legend-text { font: 11px system-ui, sans-serif; fill: var(--text-color); }
  .grid { stroke: var(--grid-color); stroke-width: 1; }
  .axis { stroke: var(--axis-color); stroke-width: 1.5; }
  .legend-bg { fill: var(--legend-bg); stroke: var(--legend-border); }
</style>
"#,
    );
}

fn write_background(svg: &mut String, width: u32, height: u32) {
    let _ = writeln!(
        svg,
        r#"<rect class="background" width="{width}" height="{height}"/>"#,
    );
}

fn write_title(svg: &mut String, title: &str, width: u32) {
    if title.is_empty() {
        return;
    }
    let _ = writeln!(
        svg,
        r#"<text x="{:.1}" y="30" text-anchor="middle" class="title">{}</text>"#,
        f64::from(width) / 2.0,
        svg_escape(title),
    );
}

fn write_grid(svg: &mut String, layout: &Layout, b: &Bounds) {
    let x_step = nice_step(b.x_max - b.x_min, 5);
    let x_start = ceil_pos(b.x_min / x_step) * x_step;
    let mut x = x_start;
    while x <= b.x_max + x_step * 0.01 {
        let px = layout.map_x(x, b);
        let _ = writeln!(
            svg,
            r#"<line x1="{px:.1}" y1="{:.1}" x2="{px:.1}" y2="{:.1}" class="grid"/>"#,
            layout.margin_top,
            layout.margin_top + layout.plot_height,
        );
        x += x_step;
    }

    let y_step = nice_step(b.y_max - b.y_min, 5);
    let y_start = ceil_pos(b.y_min / y_step) * y_step;
    let mut y = y_start;
    while y <= b.y_max + y_step * 0.01 {
        let py = layout.map_y(y, b);
        let _ = writeln!(
            svg,
            r#"<line x1="{:.1}" y1="{py:.1}" x2="{:.1}" y2="{py:.1}" class="grid"/>"#,
            layout.margin_left,
            layout.margin_left + layout.plot_width,
        );
        y += y_step;
    }
}

fn write_axes(svg: &mut String, layout: &Layout) {
    // X axis
    let _ = writeln!(
        svg,
        r#"<line x1="{:.1}" y1="{:.1}" x2="{:.1}" y2="{:.1}" class="axis"/>"#,
        layout.margin_left,
        layout.margin_top + layout.plot_height,
        layout.margin_left + layout.plot_width,
        layout.margin_top + layout.plot_height,
    );
    // Y axis
    let _ = writeln!(
        svg,
        r#"<line x1="{:.1}" y1="{:.1}" x2="{:.1}" y2="{:.1}" class="axis"/>"#,
        layout.margin_left,
        layout.margin_top,
        layout.margin_left,
        layout.margin_top + layout.plot_height,
    );
}

fn write_tick_labels(svg: &mut String, layout: &Layout, b: &Bounds) {
    // X ticks
    let x_step = nice_step(b.x_max - b.x_min, 5);
    let x_start = ceil_pos(b.x_min / x_step) * x_step;
    let mut x = x_start;
    while x <= b.x_max + x_step * 0.01 {
        let px = layout.map_x(x, b);
        let _ = writeln!(
            svg,
            r#"<text x="{px:.1}" y="{:.1}" text-anchor="middle" class="tick-label">{}</text>"#,
            layout.margin_top + layout.plot_height + 20.0,
            format_tick(x),
        );
        x += x_step;
    }

    // Y ticks
    let y_step = nice_step(b.y_max - b.y_min, 5);
    let y_start = ceil_pos(b.y_min / y_step) * y_step;
    let mut y = y_start;
    while y <= b.y_max + y_step * 0.01 {
        let py = layout.map_y(y, b);
        let _ = writeln!(
            svg,
            r#"<text x="{:.1}" y="{:.1}" text-anchor="end" dominant-baseline="middle" class="tick-label">{}</text>"#,
            layout.margin_left - 8.0,
            py,
            format_tick(y),
        );
        y += y_step;
    }
}

fn write_axis_labels(svg: &mut String, layout: &Layout, x_label: &str, y_label: &str) {
    if !x_label.is_empty() {
        let _ = writeln!(
            svg,
            r#"<text x="{:.1}" y="{:.1}" text-anchor="middle" class="axis-label">{}</text>"#,
            layout.margin_left + layout.plot_width / 2.0,
            layout.height - 20.0,
            svg_escape(x_label),
        );
    }

    if !y_label.is_empty() {
        let mid_y = layout.margin_top + layout.plot_height / 2.0;
        let _ = writeln!(
            svg,
            r#"<text x="25" y="{mid_y:.1}" text-anchor="middle" class="axis-label" transform="rotate(-90 25 {mid_y:.1})">{}</text>"#,
            svg_escape(y_label),
        );
    }
}

fn write_series(svg: &mut String, layout: &Layout, series: &Series, b: &Bounds) {
    if series.points.is_empty() {
        return;
    }

    // Polyline
    let _ = write!(
        svg,
        r#"<polyline fill="none" stroke="{}" stroke-width="2" points=""#,
        svg_escape(&series.color),
    );
    for (i, p) in series.points.iter().enumerate() {
        let px = layout.map_x(p.x, b);
        let py = layout.map_y(p.y, b);
        if i > 0 {
            svg.push(' ');
        }
        let _ = write!(svg, "{px:.1},{py:.1}");
    }
    svg.push_str("\"/>\n");

    // Circle markers with white stroke for overlap separation
    for p in &series.points {
        let px = layout.map_x(p.x, b);
        let py = layout.map_y(p.y, b);
        let _ = writeln!(
            svg,
            r#"<circle cx="{px:.1}" cy="{py:.1}" r="3" fill="{}" stroke="white" stroke-width="1"/>"#,
            svg_escape(&series.color),
        );
    }
}

fn write_legend(svg: &mut String, layout: &Layout, series: &[&Series]) {
    if series.is_empty() {
        return;
    }

    let legend_x = layout.margin_left + layout.plot_width + 12.0;
    let legend_y = layout.margin_top + 5.0;
    let legend_h = 10.0 + series.len() as f64 * 20.0;

    let _ = writeln!(
        svg,
        r#"<rect x="{legend_x:.1}" y="{:.1}" width="120" height="{legend_h:.1}" rx="4" class="legend-bg"/>"#,
        legend_y - 5.0,
    );

    for (i, s) in series.iter().enumerate() {
        let y = legend_y + 12.0 + i as f64 * 20.0;

        // Line swatch
        let _ = writeln!(
            svg,
            r#"<line x1="{:.1}" y1="{y:.1}" x2="{:.1}" y2="{y:.1}" stroke="{}" stroke-width="2"/>"#,
            legend_x + 6.0,
            legend_x + 22.0,
            svg_escape(&s.color),
        );
        // Circle marker on swatch
        let _ = writeln!(
            svg,
            r#"<circle cx="{:.1}" cy="{y:.1}" r="3" fill="{}" stroke="white" stroke-width="1"/>"#,
            legend_x + 14.0,
            svg_escape(&s.color),
        );
        // Label
        let _ = writeln!(
            svg,
            r#"<text x="{:.1}" y="{:.1}" class="legend-text">{}</text>"#,
            legend_x + 28.0,
            y + 4.0,
            svg_escape(&s.name),
        );
    }
}

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------

/// Format a tick value adaptively based on magnitude.
fn format_tick(v: f64) -> String {
    let abs = v.abs();
    if abs < 0.0001 && abs > 0.0 {
        format!("{v:.6}")
    } else if abs < 0.1 {
        // Trim trailing zeros from 4-decimal format
        let s = format!("{v:.4}");
        trim_trailing_zeros(&s)
    } else if abs < 100.0 {
        let s = format!("{v:.2}");
        trim_trailing_zeros(&s)
    } else {
        let s = format!("{v:.1}");
        trim_trailing_zeros(&s)
    }
}

/// Trim trailing zeros after a decimal point, but keep at least one digit.
fn trim_trailing_zeros(s: &str) -> String {
    if !s.contains('.') {
        return String::from(s);
    }
    let trimmed = s.trim_end_matches('0');
    if trimmed.ends_with('.') {
        // Keep one decimal: "1." -> "1.0"
        let mut result = String::from(trimmed);
        result.push('0');
        result
    } else {
        String::from(trimmed)
    }
}

/// Compute a human-readable step size for axis ticks.
///
/// Returns values from the 1-2-5 sequence scaled to the appropriate magnitude,
/// producing clean tick labels like 0.1, 0.2, 0.5, 1, 2, 5, 10, etc.
///
/// # Examples
///
/// ```
/// use bench_chart::nice_step;
///
/// assert!((nice_step(10.0, 5) - 2.0).abs() < 0.01);
/// assert!((nice_step(1.0, 5) - 0.2).abs() < 0.01);
/// assert!((nice_step(100.0, 5) - 20.0).abs() < 0.01);
/// ```
pub fn nice_step(range: f64, target_ticks: usize) -> f64 {
    if range <= 0.0 || target_ticks == 0 {
        return 1.0;
    }

    let raw_step = range / target_ticks as f64;

    // Find the power-of-10 magnitude <= raw_step (replaces 10^floor(log10(x)))
    let magnitude = magnitude_of(raw_step);
    let normalized = raw_step / magnitude;

    let nice = if normalized <= 1.0 {
        1.0
    } else if normalized <= 2.0 {
        2.0
    } else if normalized <= 5.0 {
        5.0
    } else {
        10.0
    };

    nice * magnitude
}

/// Find the largest power of 10 that is <= x. Pure integer-loop, no transcendentals.
fn magnitude_of(x: f64) -> f64 {
    if x <= 0.0 {
        return 1.0;
    }
    let mut mag = 1.0;
    if x >= 1.0 {
        while mag * 10.0 <= x {
            mag *= 10.0;
        }
    } else {
        while mag > x {
            mag /= 10.0;
        }
    }
    mag
}

/// Ceiling for positive f64 values (no libm needed).
fn ceil_pos(x: f64) -> f64 {
    let i = x as i64;
    if x > i as f64 {
        (i + 1) as f64
    } else {
        i as f64
    }
}

/// Escape special XML characters for safe SVG text content.
fn svg_escape(s: &str) -> String {
    // Fast path: no escaping needed
    if !s.bytes().any(|b| matches!(b, b'&' | b'<' | b'>' | b'"')) {
        return String::from(s);
    }
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

/// Color palette and named constants for chart series.
pub mod colors {
    /// 14-color palette with good visual separation. Colors are assigned in
    /// order, so sorting series alphabetically gives stable color assignment.
    pub const PALETTE: &[&str] = &[
        RED, BLUE, GREEN, PURPLE, ORANGE, BROWN, PINK, GREY, TEAL, SALMON, PERIWINKLE, ROSE, LIME,
        YELLOW,
    ];

    pub const RED: &str = "#e41a1c";
    pub const BLUE: &str = "#377eb8";
    pub const GREEN: &str = "#4daf4a";
    pub const PURPLE: &str = "#984ea3";
    pub const ORANGE: &str = "#ff7f00";
    pub const BROWN: &str = "#a65628";
    pub const PINK: &str = "#f781bf";
    pub const GREY: &str = "#999999";
    pub const TEAL: &str = "#66c2a5";
    pub const SALMON: &str = "#fc8d62";
    pub const PERIWINKLE: &str = "#8da0cb";
    pub const ROSE: &str = "#e78ac3";
    pub const LIME: &str = "#a6d854";
    pub const YELLOW: &str = "#ffd92f";
}

#[cfg(test)]
mod tests {
    extern crate alloc;
    use alloc::string::ToString;

    use super::*;

    #[test]
    fn empty_chart_renders() {
        let svg = Chart::new("Empty").render_svg();
        assert!(svg.starts_with("<svg"));
        assert!(svg.contains("</svg>"));
        assert!(svg.contains("No data available"));
    }

    #[test]
    fn single_series_renders_valid_svg() {
        let svg = Chart::new("Single")
            .x_label("BPP")
            .y_label("Quality")
            .series(
                Series::new("mozjpeg", colors::RED)
                    .point(0.5, 70.0)
                    .point(0.8, 80.0)
                    .point(1.5, 90.0),
            )
            .render_svg();

        assert!(svg.starts_with("<svg"));
        assert!(svg.contains("</svg>"));
        assert!(svg.contains("Single"));
        assert!(svg.contains("mozjpeg"));
        assert!(svg.contains("polyline"));
        assert!(svg.contains("circle"));
        assert!(svg.contains("BPP"));
        assert!(svg.contains("Quality"));
    }

    #[test]
    fn multi_series_renders_valid_svg() {
        let svg = Chart::new("Multi")
            .series(
                Series::new("codec-a", colors::RED)
                    .point(0.5, 70.0)
                    .point(1.0, 85.0),
            )
            .series(
                Series::new("codec-b", colors::BLUE)
                    .point(0.4, 72.0)
                    .point(0.9, 88.0),
            )
            .series(
                Series::new("codec-c", colors::GREEN)
                    .point(0.6, 68.0)
                    .point(1.1, 83.0),
            )
            .render_svg();

        assert!(svg.contains("codec-a"));
        assert!(svg.contains("codec-b"));
        assert!(svg.contains("codec-c"));
        assert!(svg.contains(colors::RED));
        assert!(svg.contains(colors::BLUE));
        assert!(svg.contains(colors::GREEN));
    }

    #[test]
    fn nice_step_values() {
        assert!((nice_step(10.0, 5) - 2.0).abs() < 0.01);
        assert!((nice_step(1.0, 5) - 0.2).abs() < 0.01);
        assert!((nice_step(100.0, 5) - 20.0).abs() < 0.01);
        assert!((nice_step(0.5, 5) - 0.1).abs() < 0.01);
        // Edge cases
        assert_eq!(nice_step(0.0, 5), 1.0);
        assert_eq!(nice_step(-1.0, 5), 1.0);
        assert_eq!(nice_step(10.0, 0), 1.0);
    }

    #[test]
    fn lower_is_better_inverts_y() {
        let chart_normal = Chart::new("Normal")
            .series(
                Series::new("s", colors::RED)
                    .point(1.0, 10.0)
                    .point(2.0, 20.0),
            )
            .render_svg();
        let chart_inverted = Chart::new("Inverted")
            .lower_is_better(true)
            .series(
                Series::new("s", colors::RED)
                    .point(1.0, 10.0)
                    .point(2.0, 20.0),
            )
            .render_svg();

        // Both should render valid SVG
        assert!(chart_normal.contains("<svg"));
        assert!(chart_inverted.contains("<svg"));
        // The polyline points should differ (Y coords are inverted)
        let normal_points = extract_polyline_points(&chart_normal);
        let inverted_points = extract_polyline_points(&chart_inverted);
        assert_ne!(normal_points, inverted_points);
    }

    #[test]
    fn svg_escape_special_chars() {
        assert_eq!(svg_escape("a<b>c"), "a&lt;b&gt;c");
        assert_eq!(svg_escape("a&b"), "a&amp;b");
        assert_eq!(svg_escape("a\"b"), "a&quot;b");
        assert_eq!(svg_escape("plain"), "plain");
    }

    #[test]
    fn series_builder() {
        let s = Series::new("test", "#000")
            .point(1.0, 2.0)
            .labeled_point(3.0, 4.0, "q75")
            .points([(5.0, 6.0), (7.0, 8.0)]);

        assert_eq!(s.points.len(), 4);
        assert_eq!(s.points[0].x, 1.0);
        assert!(s.points[1].label.as_deref() == Some("q75"));
    }

    #[test]
    fn custom_size() {
        let svg = Chart::new("Small")
            .size(400, 300)
            .series(Series::new("s", colors::RED).point(1.0, 2.0))
            .render_svg();

        assert!(svg.contains("viewBox=\"0 0 400 300\""));
    }

    #[test]
    fn dark_mode_css_present() {
        let svg = Chart::new("Theme")
            .series(Series::new("s", colors::RED).point(1.0, 2.0))
            .render_svg();

        assert!(svg.contains("prefers-color-scheme: dark"));
        assert!(svg.contains("--bg-color"));
        assert!(svg.contains("--text-color"));
    }

    #[test]
    fn format_tick_adaptive() {
        assert_eq!(format_tick(0.00005), "0.000050");
        assert_eq!(format_tick(0.05), "0.05");
        assert_eq!(format_tick(1.0), "1.0");
        assert_eq!(format_tick(1.50), "1.5");
        assert_eq!(format_tick(42.0), "42.0");
        assert_eq!(format_tick(150.0), "150.0");
    }

    #[test]
    fn palette_has_14_colors() {
        assert_eq!(colors::PALETTE.len(), 14);
    }

    /// Helper: extract polyline points attribute for comparison.
    fn extract_polyline_points(svg: &str) -> Option<String> {
        let start = svg.find("points=\"")? + 8;
        let end = start + svg[start..].find('"')?;
        Some(svg[start..end].to_string())
    }
}
