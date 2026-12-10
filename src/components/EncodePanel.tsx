import { useMemo, useState } from "react";
import { encodeText } from "../lib/wordCodec";
import { CopyButton } from "./CopyButton";

export function EncodePanel() {
  const [text, setText] = useState("");
  const result = useMemo(() => encodeText(text), [text]);
  const spelled = result.unknownWords.length;
  const rare = !spelled && result.emojiCount > result.wordCount;

  return (
    <section className="panel">
      <h2>Encode</h2>

      <div className="field">
        <label className="field-label" htmlFor="encode-text">
          Text
        </label>
        <textarea
          id="encode-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type words"
          rows={4}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
        />
      </div>

      <div className="field">
        <span className="field-label">Emoji</span>
        {result.error ? (
          <p className="error-box">{result.error}</p>
        ) : (
          <div className="output emoji-output" aria-live="polite">
            {result.wire || <span className="placeholder">Emoji appear here.</span>}
          </div>
        )}
      </div>

      <div className="actions">
        <CopyButton text={result.error ? "" : result.wire} label="Copy" />
        <button className="button plain" type="button" onClick={() => setText("")} disabled={!text}>
          Clear
        </button>
      </div>

      {spelled > 0 && (
        <p className="note">
          {spelled} {spelled === 1 ? "word was" : "words were"} spelled out.
        </p>
      )}
      {rare && <p className="note">Rare words use two emojis.</p>}
    </section>
  );
}
