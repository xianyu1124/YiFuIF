//! Literal Japanese reading overrides. Never change transcript or translation input.
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::borrow::Cow;

#[derive(Clone, Serialize, Deserialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Pronunciation {
    word: String,
    kana: String,
    romaji: String,
    context: String,
}

impl Pronunciation {
    pub fn valid(&self) -> bool {
        let clean = |s: &str, max| s == s.trim() && s.chars().count() <= max
            && !s.chars().any(char::is_control);
        !self.word.is_empty() && clean(&self.word, 80)
            && self.word.chars().any(|c| matches!(c, 'ぁ'..='ヿ'|'一'..='鿿'|'々'))
            && (!self.kana.is_empty() || !self.romaji.is_empty())
            && clean(&self.kana, 64) && clean(&self.romaji, 64)
            && (self.kana.is_empty() || (self.kana.chars().any(|c| matches!(c, 'ぁ'..='ゖ'|'ァ'..='ヺ'))
                && self.kana.chars().all(|c| matches!(c, 'ぁ'..='ヿ'|' '|'　'))))
            && (self.romaji.is_empty() || (self.romaji.chars().any(|c| c.is_ascii_alphabetic() || "āīūēōĀĪŪĒŌâîûêôÂÎÛÊÔ".contains(c))
                && self.romaji.chars().all(|c| c.is_ascii_alphabetic() || "āīūēōĀĪŪĒŌâîûêôÂÎÛÊÔ'’ -".contains(c))))
            && clean(&self.context, 120)
            && (self.context.is_empty() || self.context.matches(&self.word).count() == 1)
    }

    pub fn same_key(&self, other: &Self) -> bool {
        self.word == other.word && self.context == other.context
    }
}

fn han(c: char) -> bool {
    matches!(c, '\u{3400}'..='\u{4dbf}' | '一'..='鿿' | '\u{f900}'..='\u{faff}'
        | '\u{20000}'..='\u{323af}' | '々' | '〆' | 'ヶ')
}

// Offsets in the engine protocol are Unicode scalar indices, not UTF-8 bytes.
pub fn apply<'a>(text: &'a str, marks: &'a [Value], rules: &'a [Pronunciation],
    mode: &str, from: &str) -> Option<Vec<(usize, &'a str, &'a str)>> {
    if rules.is_empty() || !matches!(mode, "kana" | "romaji") || text.is_empty()
        || text.len() > 4096 || text.starts_with('🎵')
        || !(from == "ja" || from == "auto" && (!marks.is_empty()
            || text.chars().any(|c| matches!(c, 'ぁ'..='ヿ')))) {
        return None;
    }
    // Prefer a specific collocation, then the longer word. Consume overlapping
    // spans only once. User text is matched literally, never as a regex.
    let mut candidates = Vec::new();
    for rule in rules {
        let note = if mode == "kana" { &rule.kana } else { &rule.romaji };
        if note.is_empty() { continue; }
        let scoped = !rule.context.is_empty();
        let key = if scoped { &rule.context } else { &rule.word };
        if !text.contains(key.as_str()) { continue; }
        let Some(at) = key.find(&rule.word) else { continue };
        candidates.push((scoped, key.as_str(), at, rule.word.as_str(), note.as_str()));
    }
    if candidates.is_empty() { return None; }
    // Stable sorting breaks ties in favor of the most recently saved rule.
    candidates.sort_by_key(|&(scoped, key, _, word, _)| {
        std::cmp::Reverse((scoped, key.chars().count(), word.chars().count()))
    });
    let offsets: Vec<_> = text.char_indices().map(|(i, _)| i).chain([text.len()]).collect();
    let mut occupied = vec![false; offsets.len()];
    let mut inside = vec![false; offsets.len()];
    // A bare 生 must not steal the last character of the automatic 学生 token.
    // A more specific phrase supplied by the user can override segmentation.
    for mark in marks {
        let (Some(i), Some(base)) = (mark[0].as_u64(), mark[1].as_str()) else { continue };
        let i = i as usize;
        if i < offsets.len() && !base.is_empty() && text[offsets[i]..].starts_with(base) {
            inside[i + 1..i + base.chars().count()].fill(true);
        }
    }
    let mut out = Vec::new();
    for (scoped, key, at, word, note) in candidates {
        let single = !scoped && word.chars().count() == 1 && word.starts_with(han);
        for (pos, _) in text.match_indices(key) {
            // Tokenization is asynchronous. Never guess that a single kanji
            // inside a compound stands alone just because the marks aren't ready.
            if single && (text[..pos].ends_with(han)
                || text[pos+word.len()..].starts_with(|c| han(c) || ('ぁ'..='ゖ').contains(&c))) {
                continue;
            }
            let Ok(i) = offsets.binary_search(&(pos + at)) else { continue };
            let Ok(end) = offsets.binary_search(&(pos + at + word.len())) else { continue };
            if !scoped && (inside[i] || inside[end]) { continue; }
            if occupied[i..end].contains(&true) { continue; }
            occupied[i..end].fill(true);
            out.push((i, word, note));
        }
    }
    if out.is_empty() { return None; }
    for mark in marks {
        let (Some(i), Some(base), Some(note)) = (mark[0].as_u64(), mark[1].as_str(), mark[2].as_str()) else { continue };
        let i = i as usize;
        if !base.is_empty() && i < offsets.len() && text[offsets[i]..].starts_with(base)
            && !occupied[i..i + base.chars().count()].contains(&true) {
            out.push((i, base, note));
        }
    }
    out.sort_unstable_by_key(|m| m.0);
    Some(out)
}

pub fn for_obs<'a>(msg: &'a Value, cfg: &Value, rules: &[Pronunciation]) -> Cow<'a, Value> {
    if msg["draft"] != true {
        if let Some(marks) = apply(msg["a"].as_str().unwrap_or(""),
            msg["reading"].as_array().map(Vec::as_slice).unwrap_or(&[]), rules,
            cfg["readingMode"].as_str().unwrap_or(""), cfg["from"].as_str().unwrap_or("")) {
            let mut copy = msg.clone();
            copy["reading"] = serde_json::json!(marks);
            return Cow::Owned(copy);
        }
    }
    Cow::Borrowed(msg)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn rule(word: &str, kana: &str, romaji: &str, context: &str) -> Pronunciation {
        Pronunciation {
            word: word.into(), kana: kana.into(), romaji: romaji.into(), context: context.into(),
        }
    }

    #[test]
    fn context_only_corrects_the_right_occurrence() {
        let text = "🌙人気のない駅にも人気がある";
        let auto = json!([[1,"人気","にんき"],[6,"駅","えき"],[9,"人気","にんき"]]);
        let marks = auto.as_array().unwrap();
        let rules = [rule("人気", "ひとけ", "hitoke", "人気のない")];
        let result = apply(text, marks, &rules, "kana", "ja").unwrap();
        assert_eq!(result, [(1,"人気","ひとけ"),(6,"駅","えき"),(9,"人気","にんき")]);
        assert!(apply("人気の店", &[], &rules, "kana", "ja").is_none());
        assert_eq!(apply(text, &[], &rules, "romaji", "auto").unwrap(), [(1,"人気","hitoke")]);
        assert!(apply(text, marks, &rules, "off", "ja").is_none());
        assert!(apply(text, marks, &rules, "kana", "zh").is_none());
        assert!(apply(text, marks, &[], "kana", "ja").is_none());
    }

    #[test]
    fn collocations_then_longest_words_take_priority() {
        let rules = [rule("生", "せい", "", ""), rule("生物", "せいぶつ", "seibutsu", ""),
            rule("生物", "なまもの", "", "生物です")];
        let text = "生物と生物です";
        assert_eq!(apply(text, &[], &rules, "kana", "ja").unwrap(),
            [(0,"生物","せいぶつ"), (3,"生物","なまもの")]);
        assert_eq!(apply(text, &[], &rules, "romaji", "ja").unwrap(),
            [(0,"生物","seibutsu"), (3,"生物","seibutsu")]);
        assert!(apply("生", &[], &rules, "romaji", "ja").is_none());
        assert!(apply("生", &[], &rules, "kana", "auto").is_none());
    }

    #[test]
    fn short_overrides_do_not_replace_part_of_an_automatic_compound() {
        let rules = [rule("生", "なま", "nama", "")];
        let marks = json!([[0,"生","せい"],[5,"学生","がくせい"]]);
        let result = apply("生ビールと学生。", marks.as_array().unwrap(), &rules, "kana", "ja").unwrap();
        assert_eq!(result, [(0, "生", "なま"), (5, "学生", "がくせい")]);
        assert_eq!(apply("学生", &[json!([0,"学生","がくせい"])], &rules, "kana", "ja"), None);
    }

    #[test]
    fn obs_changes_only_the_reading_and_leaves_the_record_intact() {
        let rules = [rule("明日", "あす", "asu", "")];
        let row = json!({"a":"明日","b":"明天","reading":[[0,"明日","あした"]]});
        let cfg = json!({"readingMode":"kana","from":"ja"});
        let corrected = for_obs(&row, &cfg, &rules);
        assert_eq!(corrected["a"], row["a"]);
        assert_eq!(corrected["b"], row["b"]);
        assert_eq!(corrected["reading"], json!([[0,"明日","あす"]]));
        assert_eq!(row["reading"][0][2], "あした");
    }

    #[test]
    fn validate_readings_and_distinct_keys() {
        let base = rule("東京", "トウキョウ", "Tōkyō", "");
        assert!(base.valid());
        assert!(base.same_key(&rule("東京", "とうきょう", "", "")));
        assert!(!base.same_key(&rule("東京", "とうきょう", "", "東京駅")));
        assert!(rule("東京", "", "Tōkyō", "").valid());
        assert!(!rule("東京", "", "", "").valid());
        assert!(!rule("東京", "123", "", "").valid());
        assert!(!rule("東京", "とうきょう", "", "大阪駅").valid());
        assert!(!rule("東京", "とうきょう", "", "東京と東京").valid());
        assert!(!rule("東京", "", "東京", "").valid());
    }
}
