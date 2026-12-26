import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button, Field } from "../components/index.ts";
import type { Design } from "../web/design.ts";
import * as L from "../web/languages.ts";

// Under Details: which languages the website has, and the words still to translate. A person types them.
export function Languages({ d, onPut }: { d: Design; onPut: (next: Design, key?: string) => void }) {
  const [code, setCode] = useState("");
  const [all, setAll] = useState(false);
  const has = d.langs ?? [];
  const lang = has.find((l) => l.code === code) ?? has[0];
  const left = lang ? L.missingWords(d, lang.code) : [];
  // The list stays as it was while you type, so a box doesn't vanish after its first letter.
  const [waiting, setWaiting] = useState<{ code: string; words: string[] }>({ code: "", words: [] });
  if (lang && waiting.code !== lang.code) setWaiting({ code: lang.code, words: left });
  const shown = lang ? L.wordsOf(d).filter((w) => all || waiting.words.includes(w) || left.includes(w)) : [];
  return (
    <div className="st-fields">
      <h3>Languages</h3>
      <Field as="select" label="Your words are written in" value={L.mainOf(d)} onChange={(e) => onPut(L.setMain(d, e.target.value))}>
        {L.LANGUAGES.map(([c, name]) => <option key={c} value={c}>{name}</option>)}
      </Field>
      <Field as="select" label="Add a language" value="" onChange={(e) => { setCode(e.target.value); onPut(L.addLanguage(d, e.target.value)); }}>
        <option value="">Choose one</option>
        {L.LANGUAGES.filter(([c]) => c !== L.mainOf(d) && !has.some((l) => l.code === c)).map(([c, name]) => <option key={c} value={c}>{name}</option>)}
      </Field>
      {lang ? (
        <>
          <Field as="select" label="Translate into" value={lang.code} onChange={(e) => setCode(e.target.value)}>
            {has.map((l) => <option key={l.code} value={l.code}>{L.nameOf(l.code)}</option>)}
          </Field>
          <p role="status">{left.length ? `${left.length} still to translate.` : "Everything is translated."} Ask someone who speaks {L.nameOf(lang.code)} to check it.</p>
          <Button onClick={() => (setAll(!all), setWaiting({ code: lang.code, words: left }))}>{all ? "Show only missing words" : "Show all words"}</Button>
          {shown.map((w) => <Field key={`${lang.code}:${w}`} as="textarea" rows={2} label={w} maxLength={4000} lang={lang.code} dir={L.dirOf(lang.code)} value={lang.words[w] ?? ""} onChange={(e) => onPut(L.setWord(d, lang.code, w, e.target.value), `word:${lang.code}:${w}`)} />)}
          <Button kind="ghost" onClick={() => onPut(L.removeLanguage(d, lang.code))}><Trash2 size={18} aria-hidden="true" /> Remove {L.nameOf(lang.code)}</Button>
          <p className="muted">Removed one by mistake? Press Undo at the top.</p>
        </>
      ) : null}
    </div>
  );
}
