//! Native line breaking and a short-lived cached subtitle transition.
use super::*;
use std::time::Instant;
use unicode_segmentation::UnicodeSegmentation;

// Locate the longest typographic run fitting the actual GDI font. The Win32
// result counts UTF-16 code units, not Rust byte offsets or graphemes.
fn break_at(s: &str, units: usize) -> usize {
    let mut end = 0;
    let mut count = 0;
    for (index, g) in s.grapheme_indices(true) {
        count += g.encode_utf16().count();
        if count > units && end != 0 {
            break;
        }
        end = index + g.len();
    }
    if end == s.len() {
        return end;
    }
    let prefix = &s[..end];
    let next = s[end..].chars().next().unwrap();
    if next.is_whitespace() {
        return end;
    }
    // Avoid an isolated CJK character with closing punctuation on the last line.
    if next as u32 >= 0x2e80 && s[end..].graphemes(true).take(4).count() <= 3 {
        let len = s.graphemes(true).count();
        if len >= 7 {
            if let Some((i, g)) = s.grapheme_indices(true).nth(len.div_ceil(2)) {
                if i > 0
                    && i <= end
                    && !g.starts_with(|c: char| "，、。！？：；”…》）】".contains(c))
                {
                    return i;
                }
            }
        }
    }
    if "，、。！？：；”…》）】,.!?:;)".contains(next) {
        if let Some((i, _)) = prefix.grapheme_indices(true).next_back() {
            if i > 0 {
                return i;
            }
        }
    }
    // Prefer word boundaries. Allow a hard wrap only for a single long token.
    prefix
        .split_word_bound_indices()
        .next_back()
        .map(|(i, last)| {
            if i != 0
                && !last.trim().is_empty()
                && next.is_ascii_alphanumeric()
                && last.ends_with(|c: char| c.is_ascii_alphanumeric())
            {
                i
            } else {
                end
            }
        })
        .unwrap_or(end)
}

pub(super) unsafe fn wrap<'a>(
    dc: HDC,
    source: &'a str,
    width: i32,
    face: &str,
    size: i32,
    weight: i32,
) -> Vec<&'a str> {
    let mut rows = Vec::new();
    if source.is_empty() {
        return rows;
    }
    if source == "\u{200b}" {
        rows.push(source);
        return rows;
    }
    let f = font(face, size, weight);
    let old = SelectObject(dc, f);
    for paragraph in source.lines() {
        let mut s = paragraph.trim();
        let units: Vec<_> = s.encode_utf16().collect();
        let mut start = 0;
        while !s.is_empty() {
            let mut fit = 0;
            let mut bounds = SIZE::default();
            let count = (units.len() - start).min(16384);
            let ok = GetTextExtentExPointW(
                dc,
                units[start..].as_ptr(),
                count as _,
                width,
                &mut fit,
                null_mut(),
                &mut bounds,
            );
            let end = if ok != 0 && fit as usize == units.len() - start {
                s.len()
            } else {
                break_at(s, fit.max(1) as usize)
            };
            rows.push(s[..end].trim_end());
            let rest = s[end..].trim_start();
            start += s[..s.len() - rest.len()].encode_utf16().count();
            s = rest;
        }
    }
    SelectObject(dc, old);
    DeleteObject(f);
    rows
}

pub(super) struct Pair<'a>(pub Vec<&'a str>, pub Vec<&'a str>);
impl Pair<'_> {
    pub fn height(&self, a: i32, b: i32, gap: i32) -> i32 {
        if self.0.is_empty() && self.1.is_empty() {
            return a;
        }
        a * self.0.len() as i32
            + b * self.1.len() as i32
            + if self.0.is_empty() || self.1.is_empty() {
                0
            } else {
                gap
            }
    }
    pub fn pages(&self, a: i32, b: i32, gap: i32, cap: i32) -> usize {
        let fits = |n| {
            a * self.0.len().div_ceil(n) as i32
                + b * self.1.len().div_ceil(n) as i32
                + (if self.0.is_empty() || self.1.is_empty() {
                    0
                } else {
                    gap
                })
                <= cap
        };
        let (mut lo, mut hi) = (1, self.0.len().max(self.1.len()).max(1));
        while lo < hi {
            let mid = (lo + hi) / 2;
            if fits(mid) {
                hi = mid
            } else {
                lo = mid + 1
            }
        }
        lo
    }
    pub fn select(&mut self, page: usize, pages: usize) {
        for lines in [&mut self.0, &mut self.1] {
            let n = lines.len();
            if n == 0 {
                continue;
            }
            let start = n * page / pages;
            let end = (n * (page + 1) / pages).max(start + 1);
            lines.truncate(end);
            lines.drain(..start);
        }
    }
}

pub(super) unsafe fn draw(
    dc: HDC,
    factor: i32,
    lines: &[&str],
    (face, size, weight): (&str, i32, i32),
    mut area: RECT,
    step: i32,
    align: u32,
) {
    if lines.is_empty() {
        return;
    }
    area.left *= factor;
    area.right *= factor;
    area.top *= factor;
    let step = step * factor;
    let f = font(face, size * factor, weight);
    let old = SelectObject(dc, f);
    for line in lines {
        if !line.is_empty() && !line.chars().all(|c| c == '\u{200b}') {
            let units = wide(line);
            area.bottom = area.top + step;
            DrawTextW(
                dc,
                units.as_ptr(),
                -1,
                &mut area,
                align | DT_SINGLELINE | DT_NOPREFIX | DT_VCENTER,
            );
        }
        area.top += step;
    }
    SelectObject(dc, old);
    DeleteObject(f);
}

pub(super) unsafe fn motion_enabled() -> bool {
    let mut enabled: i32 = 1;
    SystemParametersInfoW(
        SPI_GETCLIENTAREAANIMATION,
        0,
        (&mut enabled as *mut i32).cast(),
        0,
    );
    enabled != 0
}

pub(super) unsafe fn present(hwnd: HWND, dc: HDC, size: SIZE, dst: *const POINT, alpha: u8) {
    let blend = BLENDFUNCTION {
        BlendOp: AC_SRC_OVER as _,
        BlendFlags: 0,
        SourceConstantAlpha: alpha,
        AlphaFormat: AC_SRC_ALPHA as _,
    };
    UpdateLayeredWindow(
        hwnd,
        null_mut(),
        dst,
        &size,
        dc,
        &POINT::default(),
        0,
        &blend,
        ULW_ALPHA,
    );
}

// Own the selected DIB until the last frame. Only pixels occupied by incoming
// glyphs or their shadows change. The background, history and pin stay steady.
pub(super) struct Surface {
    pub dc: HDC,
    pub bitmap: HBITMAP,
    pub old: HGDIOBJ,
    pub data: *mut u32,
    pub size: SIZE,
}
impl Drop for Surface {
    fn drop(&mut self) {
        unsafe {
            if self.dc.is_null() {
                return;
            }
            SelectObject(self.dc, self.old);
            DeleteObject(self.bitmap);
            DeleteDC(self.dc);
        }
    }
}

fn mix(a: u32, b: u32, t: u32) -> u32 {
    let pair = |x: u32, y: u32| (((x & 0xff00ff) * (256 - t) + (y & 0xff00ff) * t) >> 8) & 0xff00ff;
    pair(a, b) | (pair(a >> 8, b >> 8) << 8)
}
pub(super) fn reduce_mask(src: &[u32], dst: &mut [u32], w: usize) {
    for (rows, out) in src.chunks_exact(w * 4).zip(dst.chunks_exact_mut(w)) {
        let (a, b) = rows.split_at(w * 2);
        let (top, _) = a.as_chunks::<2>();
        let (bottom, _) = b.as_chunks::<2>();
        for ((a, b), v) in top.iter().zip(bottom).zip(out) {
            *v = ((a[0] & 255) + (a[1] & 255) + (b[0] & 255) + (b[1] & 255) + 2) / 4;
        }
    }
}

// Cache just the outgoing group. The remaining rows already exist in the
// new frame, so scrolling requires no text shaping or re-rasterisation.
pub(super) struct Leading {
    width: usize,
    data: Vec<u32>,
    pub rows: usize,
}
impl Leading {
    pub fn capture(frame: &[u32], w: i32, h: i32, pad: i32, end: i32, rows: usize) -> Self {
        let end = end.clamp(pad, h).min(pad + 512);
        Self {
            width: w as usize,
            data: frame[(w * pad) as usize..(w * end) as usize].to_vec(),
            rows,
        }
    }
}
struct Roll {
    old: Leading,
    target: Vec<u32>,
    pad: usize,
    distance: usize,
}
enum Effect {
    Fade,
    Wipe,
    Center,
    Rise { travel: usize, previous: usize },
}
pub(super) struct Transition {
    roll: Option<Roll>,
    pub surface: Surface,
    pub start: Instant,
    bg: u32,
    pixels: Vec<(usize, u32)>,
    effect: Effect,
    duration: u32,
    left: usize,
    span: usize,
}

impl Transition {
    pub unsafe fn new(
        surface: Surface,
        bg: u32,
        top: i32,
        left_inset: i32,
        right_inset: i32,
        motion: &str,
        duration: u32,
    ) -> Self {
        let width = surface.size.cx as usize;
        let x0 = (left_inset.max(0) as usize).min(width);
        let x1 = width.saturating_sub(right_inset.max(0) as usize).max(x0);
        let mut pixels = Vec::new();
        let mut left = width;
        let mut right = 0;
        for y in top..surface.size.cy {
            for x in x0..x1 {
                let i = y as usize * width + x;
                let color = *surface.data.add(i);
                if color != bg {
                    pixels.push((i, color));
                    left = left.min(x);
                    right = right.max(x);
                }
            }
        }
        let effect = match motion {
            "wipe" => Effect::Wipe,
            "center" => Effect::Center,
            "rise" => {
                // Move whole pixels within the existing bottom padding. The bitmap
                // and the previous subtitle rows stay fixed during the transition.
                let height = surface.size.cy as usize;
                let free = pixels.last().map_or(0, |(i, _)| height - 1 - i / width);
                Effect::Rise { travel: free.min(9), previous: 0 }
            }
            _ => Effect::Fade,
        };
        Self {
            surface,
            roll: None,
            start: Instant::now(),
            pixels,
            bg,
            effect,
            duration: duration.clamp(120, 1200),
            left,
            span: right.saturating_sub(left).max(1),
        }
    }
    pub unsafe fn roll(&mut self, old: Leading, pad: i32, newest: i32) {
        let h = self.surface.size.cy;
        let w = self.surface.size.cx;
        if h <= 2 * pad || w <= 2 * pad || w as i64 * h as i64 > 2_500_000 {
            return;
        }
        let target = std::slice::from_raw_parts(self.surface.data, (w * h) as usize).to_vec();
        let distance = (h - pad - newest).clamp(1, h - 2 * pad) as usize;
        self.roll = Some(Roll {
            old,
            target,
            pad: pad as usize,
            distance,
        });
    }
    pub unsafe fn frame(&mut self, elapsed: u32) -> bool {
        if let Some(r) = &self.roll {
            let w = self.surface.size.cx as usize;
            let dst = std::slice::from_raw_parts_mut(self.surface.data, r.target.len());
            let h = dst.len() / w;
            let remaining = 1. - elapsed.min(self.duration) as f32 / self.duration as f32;
            let shift = (r.distance as f32 * remaining * remaining).round() as usize;
            for y in r.pad..h - r.pad {
                let x = r.pad.min(6);
                let line = &mut dst[y * w + x..(y + 1) * w - x];
                if y >= shift + r.pad {
                    line.copy_from_slice(&r.target[(y - shift) * w + x..(y + 1 - shift) * w - x]);
                } else {
                    line.fill(self.bg);
                    let ow = r.old.width;
                    let old_h = r.old.data.len() / ow;
                    let from = (old_h as isize + (y - r.pad) as isize - shift as isize) as usize;
                    if from < old_h {
                        let len = w.min(ow) - 2 * x;
                        let left = (line.len() - len) / 2;
                        let start = from * ow + (ow - len) / 2;
                        line[left..left + len].copy_from_slice(&r.old.data[start..start + len]);
                    }
                }
            }
            return shift == 0;
        }
        let duration = self.duration;
        let t = elapsed.min(duration) * 256 / duration;
        // Smooth ease-out starting from 0 so fade blooms cleanly on every replay.
        let fade = 256 - (256 - t) * (256 - t) / 256;
        let width = self.surface.size.cx as usize;
        let offset = if let Effect::Rise { travel, previous } = &mut self.effect {
            let next = (*travel * (256 - fade as usize) + 128) / 256 * width;
            if *previous != next {
                for &(i, _) in &self.pixels {
                    *self.surface.data.add(i + *previous) = self.bg;
                }
                *previous = next;
            }
            next
        } else {
            0
        };
        for &(i, target) in &self.pixels {
            let alpha = match self.effect {
                Effect::Wipe | Effect::Center => {
                    let x = ((i % width - self.left) * 256 / self.span) as u32;
                    let (progress, distance) = match self.effect {
                        Effect::Center => (fade, x.abs_diff(128) * 2),
                        _ => (t, x),
                    };
                    (progress * 320).saturating_sub(distance * 256).min(16384) / 64
                }
                _ => fade,
            };
            *self.surface.data.add(i + offset) = mix(self.bg, target, alpha);
        }
        elapsed >= duration
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn no_partial_words_or_emoji() {
        assert_eq!(&"hello world"[..break_at("hello world", 8)], "hello ");
        assert_eq!(&"e\u{301}x"[..break_at("e\u{301}x", 1)], "e\u{301}");
        assert_eq!(&"👨‍👩‍👦xyz"[..break_at("👨‍👩‍👦xyz", 3)], "👨‍👩‍👦");
        assert_eq!(&"你好，朋友"[..break_at("你好，朋友", 2)], "你");
        assert_eq!(break_at("abcdef", 3), 3);
    }
    #[test]
    fn translation_has_no_empty_original_gap() {
        let p = Pair(vec![], vec!["译文"; 3]);
        assert_eq!(p.height(30, 42, 4), 126);
        assert_eq!(p.pages(30, 42, 4, 126), 1);
        assert_eq!(p.pages(30, 42, 4, 84), 2);
    }
    #[test]
    fn page_height_retains_every_line() {
        let p = Pair(vec!["a"; 17], vec!["b"; 11]);
        let pages = p.pages(30, 42, 4, 280);
        let mut counts = (0, 0);
        for i in 0..pages {
            let mut part = Pair(p.0.clone(), p.1.clone());
            part.select(i, pages);
            assert!(part.height(30, 42, 4) <= 280);
            counts.0 += part.0.len();
            counts.1 += part.1.len();
        }
        assert_eq!(counts, (17, 11));
    }
    #[test]
    fn transition_preserves_history_and_reaches_final_pixels() {
        for motion in ["fade", "wipe"] {
            let mut data = vec![0xff333333u32; 64];
            let expected = data.clone();
            let bg = 0x88666666;
            let surface = Surface {
                dc: null_mut(),
                bitmap: null_mut(),
                old: null_mut(),
                data: data.as_mut_ptr(),
                size: SIZE { cx: 8, cy: 8 },
            };
            unsafe {
                let mut fx = Transition::new(surface, bg, 4, 1, 1, motion, 520);
                assert!(!fx.frame(0));
                assert_eq!(data[33], bg);
                assert_eq!(data[..32], expected[..32]);
                assert!(!fx.frame(140));
                assert_ne!(data[33], bg);
                if motion == "wipe" {
                    assert_eq!(data[38], bg)
                } else {
                    assert_eq!(data[38], data[33])
                }
                assert_eq!(data[39], expected[39]);
                assert!(fx.frame(600));
                assert_eq!(data, expected);
            }
        }
    }
    #[test]
    fn fade_is_premultiplied() {
        assert_eq!(mix(0x80403020, 0xff203060, 0), 0x80403020);
        assert_eq!(mix(0x80403020, 0xff203060, 256), 0xff203060);
        assert_eq!(mix(0x80403020, 0xff203060, 128), 0xbf303040);
    }
}
