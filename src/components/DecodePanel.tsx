import { useMemo, useState } from "react";
import { decodeText } from "../lib/wordCodec";
import { CopyButton } from "./CopyButton";

export function DecodePanel() {
  const [wire, setWire] = useState("");
  const result = useMemo(() => decodeText(wire), [wire]);
  const hasErrors = result.issues.length > 0;

  return (
    <section className="panel">
      <h2>Decode</h2>

      <div className="field">
        <label className="field-label" htmlFor="decode-emoji">
          Emoji
        </label>
        <textarea
          id="decode-emoji"
          value={wire}
          onChange={(event) => setWire(event.target.value)}
          placeholder="Paste emoji"
          rows={4}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
        />
      </div>

      <div className="field">
        <span className="field-label">Text</span>
        <div className="output text-output" aria-live="polite">
          {result.text || <span className="placeholder">Words appear here.</span>}
        </div>
      </div>

      <div className="actions">
        <CopyButton text={hasErrors ? "" : result.text} label="Copy" />
        <button className="button plain" type="button" onClick={() => setWire("")} disabled={!wire}>
          Clear
        </button>
      </div>

      {hasErrors && (
        <div className="error-box">
          {result.issues.slice(0, 5).map((issue, index) => (
            <div className="issue" key={`${issue.emoji}-${index}`}>
              <span className="issue-emoji">{issue.emoji}</span>
              <span>{issue.message}</span>
            </div>
          ))}
          {result.issues.length > 5 && (
            <span className="issue-more">And {result.issues.length - 5} more.</span>
          )}
        </div>
      )}
    </section>
  );
}
