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

// Measure a base and its reading as one inline box. Sizes are in half-pixels,
// shared by the line breaker, the native renderer and the WebView preview.
struct Word<'a> {
    text: &'a str,
    sound: &'a str,
    width: i32,
}
pub(super) struct Ruby<'a> {
    text: &'a str,
    words: Vec<Word<'a>>,
    reading: i32,
}

impl<'a> Ruby<'a> {
    pub(super) unsafe fn measure(
        dc: HDC, text: &'a str, cache: &'a std::collections::VecDeque<(String,Vec<serde_json::Value>)>,
        (face, size, weight, reading): (&str, i32, i32, i32), max_width: i32,
        overrides: &'a [crate::pronunciation::Pronunciation], cfg: &serde_json::Value,
    ) -> Option<Self> {
        let (original, marks) = cache.iter().rev().find(|(s,m)| {
            !s.is_empty() && !m.is_empty() && (text == s || (text.starts_with('[')
                && text.strip_suffix(s.as_str()).is_some_and(|p| p.ends_with("] "))))
        }).map(|(s, m)| (s.as_str(), m.as_slice())).unwrap_or((text, &[]));
        let corrected = crate::pronunciation::apply(original, marks, overrides,
            cfg["readingMode"].as_str().unwrap_or(""), cfg["from"].as_str().unwrap_or(""));
        if corrected.is_none() && marks.is_empty() { return None; }
        let prefix = text.len()-original.len();
        let offsets: Vec<usize> = original.char_indices().map(|(i,_)| prefix+i).collect();
        let mut words = Vec::new();
        let mut cursor = 0;
        let items = corrected.unwrap_or_else(|| marks.iter().filter_map(|mark| {
            Some((mark[0].as_u64()? as usize, mark[1].as_str()?, mark[2].as_str()?))
        }).collect());
        for (pos, base, sound) in items {
            let Some(&start) = offsets.get(pos) else { continue };
            if start<cursor || base.is_empty() || sound.is_empty() || base.contains(['\r','\n'])
                || !text[start..].starts_with(base) { continue; }
            words.extend(text[cursor..start].graphemes(true).map(Self::plain));
            cursor = start+base.len();
            words.push(Word{text:&text[start..cursor],sound,width:0});
        }
        if words.is_empty() { return None; }
        words.extend(text[cursor..].graphemes(true).map(Self::plain));
        let width = |s:&str| {
            let units = wide(s);
            let mut r = SIZE::default();
            GetTextExtentPoint32W(dc,units.as_ptr(),units.len() as i32-1,&mut r);
            r.cx
        };
        let base_font = font(face,size*2,weight);
        let old = SelectObject(dc,base_font);
        for w in &mut words { w.width = width(w.text); }
        // A dictionary token can itself be wider than the whole window. Keep
        // its text intact without guessing where a compound's reading splits.
        if words.iter().any(|w| w.width > max_width) {
            let mut split = Vec::new();
            for word in words {
                if word.width > max_width && !word.sound.is_empty() {
                    split.extend(word.text.graphemes(true).map(|text| Word {
                        text, sound: "", width: width(text),
                    }));
                } else {
                    split.push(word);
                }
            }
            words = split;
        }
        let reading = if reading == 0 { size } else { reading.min(size)*2 };
        let small = font(face,reading,500);
        SelectObject(dc,small);
        let gap = (size/3).max(6);
        for w in &mut words {
            if !w.sound.is_empty() {
                w.width = w.width.max(width(w.sound)+gap);
            }
        }
        SelectObject(dc,old);
        DeleteObject(small);
        DeleteObject(base_font);
        Some(Self{text,words,reading})
    }

    fn plain(text:&'a str) -> Word<'a> { Word{text,sound:"",width:0} }

    pub(super) fn natural(&self) -> i32 {
        self.words.split(|w| w.text.contains('\n'))
            .map(|row| row.iter().map(|w|w.width).sum::<i32>().div_euclid(2))
            .max().unwrap_or(0)
    }

    pub(super) fn wrap(&mut self, width:i32) -> Vec<&'a str> {
        let mut rows = Vec::new();
        let mut first = 0;
        while first < self.words.len() {
            if self.words[first].text.trim().is_empty() {first+=1;continue}
            let mut end = first;
            let mut used = 0;
            while let Some(w) = self.words.get_mut(end) {
                if w.text.contains('\n') {break}
                w.width = w.width.min(width);
                if used+w.width>width {break}
                used+=w.width;
                end+=1;
            }
            let closing = |word: &Word| word.text.starts_with(|c: char| {
                "，。！？、：；」』）】,.!?:;っゃゅょッャュョー".contains(c)
            });
            while end > first + 1 && self.words.get(end).is_some_and(closing) {
                end -= 1;
                used -= self.words[end].width;
            }
            // Balance the last two lines when the greedy break would orphan
            // a short ending. Move whole tokens and keep punctuation attached.
            let mut tail = 0;
            for word in &self.words[end..] {
                if word.text.contains('\n') || tail >= width / 3 { break; }
                tail += word.width;
            }
            if tail > 0 && tail < width / 3 {
                let mut best = (used - tail).abs();
                for cut in (first + 1..end).rev() {
                    let word = &self.words[cut];
                    used -= word.width;
                    tail += word.width;
                    if tail > width || (used - tail).abs() >= best { break; }
                    if !closing(word) && !word.text.trim().is_empty() {
                        end = cut;
                        best = (used - tail).abs();
                    }
                }
            }
            let start = self.words[first].text.as_ptr() as usize-self.text.as_ptr() as usize;
            let stop = self.words.get(end).map_or(self.text.len(),|w|
                w.text.as_ptr() as usize-self.text.as_ptr() as usize);
            rows.push(self.text[start..stop].trim_end());
            first=end;
        }
        rows
    }

    fn line(&self, text:&str) -> &[Word<'a>] {
        let start = text.as_ptr() as usize;
        let i = self.words.partition_point(|w| (w.text.as_ptr() as usize)<start);
        let tail = &self.words[i..];
        let count = tail.partition_point(|w| (w.text.as_ptr() as usize)<start+text.len());
        &tail[..count]
    }

    pub(super) fn preview(&self, lines:&[&str]) -> Vec<Vec<(&'a str,&'a str,i32)>> {
        lines.iter().map(|s| self.line(s).iter().map(|w|(w.text,w.sound,w.width)).collect()).collect()
    }

    pub(super) unsafe fn draw(&self, (dc, factor): (HDC, i32), lines:&[&str],
        (face,size,weight):(&str,i32,i32), area:RECT, step:i32, align:u32) {
        let main = font(face,size*factor,weight);
        let height = (self.reading*factor/2).max(1);
        let small = font(face,height,500);
        let old = SelectObject(dc,main);
        let extra = (step-size*3/2)*factor;
        let flags = DT_CENTER|DT_SINGLELINE|DT_NOPREFIX|DT_VCENTER;
        for (i,&line) in lines.iter().enumerate() {
            let words = self.line(line);
            let spare = ((area.right-area.left)*factor-words.iter().map(|w|w.width).sum::<i32>()*factor/2).max(0);
            let origin = area.left*factor+match align { DT_CENTER=>spare/2, DT_RIGHT=>spare, _=>0 };
            let top = (area.top+i as i32*step)*factor;
            let mut advance = 0;
            for word in words {
                let left = origin + advance*factor/2;
                advance+=word.width;
                let right = origin + advance*factor/2;
                let mut rect = RECT{left,right,top:top+extra,bottom:top+step*factor};
                let base=wide(word.text);
                DrawTextW(dc,base.as_ptr(),-1,&mut rect,flags);
                if word.sound.is_empty() { continue; }
                rect.top=top;
                rect.bottom=top+extra;
                SelectObject(dc,small);
                let sound=wide(word.sound);
                let mut bounds=SIZE::default();
                GetTextExtentPoint32W(dc,sound.as_ptr(),sound.len() as i32-1,&mut bounds);
                // Only a single reading wider than the entire line needs a smaller font.
                let fallback = if bounds.cx>right-left {
                    let f=font(face,(height*(right-left)/bounds.cx).max(1),500);
                    SelectObject(dc,f);
                    Some(f)
                } else { None };
                DrawTextW(dc,sound.as_ptr(),-1,&mut rect,flags);
                SelectObject(dc,main);
                if let Some(f)=fallback { DeleteObject(f); }
            }
        }
        SelectObject(dc,old);
        DeleteObject(small);
        DeleteObject(main);
    }
}

pub(super) unsafe fn draw(
    (dc, factor): (HDC, i32),
    lines: &[&str],
    (face, size, weight): (&str, i32, i32),
    mut area: RECT,
    step: i32,
    align: u32,
    draft_start: Option<usize>,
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
            // Wrapped lines borrow the original UTF-8 string. Dim only the
            // tentative tail in the coverage mask, keeping full-line shaping.
            let fixed = draft_start.map_or(line.len(), |at| {
                at.saturating_sub(line.as_ptr() as usize).min(line.len())
            });
            let flags = align | DT_SINGLELINE | DT_NOPREFIX | DT_VCENTER;
            if fixed == 0 {
                SetTextColor(dc, 0xbababa);
            }
            DrawTextW(dc, units.as_ptr(), -1, &mut area, flags);
            if fixed == 0 {
                SetTextColor(dc, 0xffffff);
            } else if fixed < line.len() && line.is_char_boundary(fixed) {
                let mut width = SIZE::default();
                let mut prefix = SIZE::default();
                let offset = line[..fixed].encode_utf16().count() as i32;
                if GetTextExtentPoint32W(dc, units.as_ptr(), units.len() as i32 - 1, &mut width) != 0
                    && GetTextExtentPoint32W(dc, units.as_ptr(), offset, &mut prefix) != 0
                {
                    let space = area.right - area.left - width.cx;
                    let x = area.left + prefix.cx + match align {
                        DT_CENTER => space / 2,
                        DT_RIGHT => space,
                        _ => 0,
                    };
                    let saved = SaveDC(dc);
                    if saved != 0 {
                        if x < area.right && IntersectClipRect(dc, x, area.top, area.right, area.bottom) > 1 {
                            PatBlt(dc, x, area.top, area.right - x, step, BLACKNESS);
                            SetTextColor(dc, 0xbababa);
                            DrawTextW(dc, units.as_ptr(), -1, &mut area, flags);
                        }
                        RestoreDC(dc, saved);
                    }
                }
            }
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
#[derive(Clone, Copy)]
enum Effect {
    Fade,
    Wipe,
    Center,
    Rise,
}

// The upper neighbour lets a moving edge share its coverage between
// adjacent scanlines. Store an extra background pixel below each stroke.
struct Pixel {
    index: usize,
    color: u32,
    above: u32,
}
struct Layer {
    pixels: Vec<Pixel>,
    left: usize,
    span: usize,
    travel: usize,
    previous: usize,
}

impl Layer {
    fn capture(
        data: &[u32],
        width: usize,
        rows: std::ops::Range<usize>,
        area: std::ops::Range<usize>,
        bg: u32,
        effect: Effect,
    ) -> Self {
        let mut pixels = Vec::new();
        let mut left = width;
        let mut right = 0;
        let mut last = rows.start;
        for y in rows.clone() {
            for x in area.clone() {
                let index = y * width + x;
                let color = data[index];
                let above = if matches!(effect, Effect::Rise) && y > rows.start {
                    data[index - width]
                } else {
                    bg
                };
                if color != bg || above != bg {
                    pixels.push(Pixel {
                        index,
                        color,
                        above,
                    });
                    left = left.min(x);
                    right = right.max(x);
                    last = y;
                }
            }
        }
        let travel = if matches!(effect, Effect::Rise) {
            rows.end.saturating_sub(last + 1).min(9)
        } else {
            0
        };
        Self {
            pixels,
            left,
            span: right.saturating_sub(left).max(1),
            travel,
            previous: 0,
        }
    }

    fn paint(&mut self, data: &mut [u32], width: usize, bg: u32, effect: Effect, t: u32) {
        let fade = 256 - (256 - t) * (256 - t) / 256;
        let distance = self.travel * (256 - fade as usize);
        let offset = distance / 256 * width;
        let fraction = (distance % 256) as u32;
        if offset != self.previous {
            for pixel in &self.pixels {
                data[pixel.index + self.previous] = bg;
            }
            self.previous = offset;
        }
        for p in &self.pixels {
            let alpha = match effect {
                Effect::Wipe | Effect::Center => {
                    let x = ((p.index % width - self.left) * 256 / self.span) as u32;
                    let (progress, distance) = match effect {
                        Effect::Center => (fade, x.abs_diff(128) * 2),
                        _ => (t, x),
                    };
                    (progress * 320).saturating_sub(distance * 256).min(16384) / 64
                }
                _ => fade,
            };
            let color = if fraction == 0 {
                p.color
            } else {
                mix(p.color, p.above, fraction)
            };
            data[p.index + offset] = mix(bg, color, alpha);
        }
    }
}

pub(super) struct Transition {
    roll: Option<Roll>,
    pub surface: Surface,
    pub start: Instant,
    bg: u32,
    incoming: Layer,
    source: Option<Layer>,
    head_start: u32,
    joined: bool,
    top: usize,
    effect: Effect,
    duration: u32,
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
        let height = surface.size.cy as usize;
        let top = top.clamp(0, surface.size.cy) as usize;
        let x0 = (left_inset.max(0) as usize).min(width);
        let x1 = width.saturating_sub(right_inset.max(0) as usize).max(x0);
        let effect = match motion {
            "wipe" => Effect::Wipe,
            "center" => Effect::Center,
            "rise" => Effect::Rise,
            _ => Effect::Fade,
        };
        let data = std::slice::from_raw_parts(surface.data, width * height);
        let incoming = Layer::capture(data, width, top..height, x0..x1, bg, effect);
        Self {
            surface,
            roll: None,
            start: Instant::now(),
            incoming,
            source: None,
            head_start: 0,
            joined: false,
            top,
            bg,
            effect,
            duration: duration.clamp(120, 1200),
        }
    }
    // The final layout may have grown or reflowed. Rebuild the source from
    // the new glyph mask but keep the elapsed time of the partial result.
    pub unsafe fn continue_source(
        &mut self,
        old: Self,
        newest: i32,
        left: i32,
        right: i32,
        pad: i32,
        gap: i32,
    ) {
        self.head_start = self
            .start
            .saturating_duration_since(old.start)
            .as_millis()
            .min(self.duration as u128) as u32;
        if self.head_start >= self.duration || newest < 0 || newest as usize >= self.top {
            return;
        }
        if let Some(roll) = old.roll {
            if newest > pad {
                self.joined = true;
                self.roll(roll.old, pad, newest - gap);
            }
            return;
        }
        let w = self.surface.size.cx as usize;
        let data = std::slice::from_raw_parts(self.surface.data, w * self.surface.size.cy as usize);
        self.source = Some(Layer::capture(
            data,
            w,
            newest as usize..self.top,
            left.max(0) as usize..w.saturating_sub(right.max(0) as usize),
            self.bg,
            self.effect,
        ));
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
        let w = self.surface.size.cx as usize;
        let h = self.surface.size.cy as usize;
        let dst = std::slice::from_raw_parts_mut(self.surface.data, w * h);
        let t = elapsed.min(self.duration) * 256 / self.duration;
        let age = elapsed.saturating_add(self.head_start).min(self.duration);
        if let Some(r) = &mut self.roll {
            // A translated line can join before the history has settled.
            // Reveal it inside the moving target, never restart the scroll.
            if self.joined {
                self.incoming
                    .paint(&mut r.target, w, self.bg, self.effect, t);
            }
            let remaining = 1. - age as f32 / self.duration as f32;
            let fixed = (r.distance as f32 * 256. * remaining * remaining).round() as usize;
            let shift = fixed / 256;
            let frac = (fixed % 256) as u32;
            let x = r.pad.min(6);
            for y in r.pad..h - r.pad {
                let line = &mut dst[y * w + x..(y + 1) * w - x];
                if y >= shift + r.pad {
                    line.copy_from_slice(&r.target[(y - shift) * w + x..(y + 1 - shift) * w - x]);
                } else {
                    line.fill(self.bg);
                    let ow = r.old.width;
                    let old_h = r.old.data.len() / ow;
                    let from = (old_h + y - r.pad).checked_sub(shift);
                    if let Some(from) = from.filter(|&f| f < old_h) {
                        let len = w.min(ow).saturating_sub(2 * x);
                        let left = (line.len() - len) / 2;
                        let start = from * ow + (ow - len) / 2;
                        line[left..left + len].copy_from_slice(&r.old.data[start..start + len]);
                    }
                }
            }
            if frac != 0 {
                for y in (r.pad..h - r.pad).rev() {
                    let (top, bottom) = dst.split_at_mut(y * w);
                    let above = &top[top.len() - w + x..top.len() - x];
                    for (pixel, &other) in bottom[x..w - x].iter_mut().zip(above) {
                        if *pixel != other {
                            *pixel = mix(*pixel, other, frac);
                        }
                    }
                }
            }
        } else {
            if let Some(layer) = &mut self.source {
                layer.paint(dst, w, self.bg, self.effect, age * 256 / self.duration);
            }
            self.incoming.paint(dst, w, self.bg, self.effect, t);
        }
        elapsed >= self.duration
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
    fn readings_reserve_space_and_wrap_with_their_base() {
        use serde_json::json;
        let text = "隣駅で妹を待つ。";
        let marks = std::collections::VecDeque::from([(
            text.to_owned(),
            vec![json!([0, "隣", "となり"]), json!([1, "駅", "えき"]),
                 json!([3, "妹", "いもうと"]), json!([5, "待", "ま"])],
        )]);
        unsafe {
            let dc = CreateCompatibleDC(null_mut());
            assert!(!dc.is_null());
            let face = ("Microsoft YaHei UI", 30, 400);
            let mut plan = Ruby::measure(dc, text, &marks, (face.0, face.1, face.2, 30), 774, &[], &json!({})).unwrap();
            let natural = plan.natural();
            let lines = plan.wrap(774);
            assert_eq!(lines.concat(), text);
            let rows = plan.preview(&lines);
            assert!(rows.iter().all(|row| row.iter().map(|w| w.2).sum::<i32>() <= 774));
            assert!(rows.last().unwrap().len() > 2);
            let words: Vec<_> = rows.iter().flatten().collect();
            assert_eq!(words[3].1, "いもうと");
            assert!(words[3].2 > words[2].2);
            let prefix = format!("[A] {text}");
            let mut wide = Ruby::measure(dc, &prefix, &marks, (face.0, face.1, face.2, 30), 4096, &[], &json!({})).unwrap();
            assert!(wide.natural() > natural);
            let line = wide.wrap(4096);
            assert_eq!(line, [prefix.as_str()]);
            assert!(wide.preview(&line)[0].contains(&("妹", "いもうと", words[3].2)));
            DeleteDC(dc);
        }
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
