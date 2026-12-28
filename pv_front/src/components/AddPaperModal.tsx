import React, { useState } from 'react';
import { Instructions } from '../types';
import { CopyButton } from './CopyButton';
import { addPrompt, addPromptForChat, parseEntry } from '../utils/prompts';

interface AddPaperModalProps {
  open: boolean;
  instructions: Instructions | null;
  onClose: () => void;
  onManual: () => void;
  onAddEntry: (entry: unknown) => Promise<boolean>;
}

export const AddPaperModal: React.FC<AddPaperModalProps> = ({
  open,
  instructions,
  onClose,
  onManual,
  onAddEntry,
}) => {
  const [request, setRequest] = useState('');
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handleManual = () => {
    onManual();
    onClose();
  };

  const handleAdd = async () => {
    let entry: unknown;
    try {
      entry = parseEntry(reply);
    } catch {
      setError("This isn't a JSON entry. Paste the whole reply, or just its JSON block.");
      return;
    }

    setError('');
    setAdding(true);
    const success = await onAddEntry(entry);
    setAdding(false);

    if (success) {
      setRequest('');
      setReply('');
      onClose();
    }
  };

  const canCopy = !!instructions && !!request.trim();

  return (
    <div className={`overlay${open ? ' open' : ''}`} onClick={handleOverlayClick}>
      <div className="modal">
        <div className="modal-title">Add paper</div>

        <div className="modal-body">
          <div className="mfield">
            <div className="mlabel">Which paper? A title, link, DOI or description</div>
            <textarea
              placeholder="Khot's 2002 paper on unique games"
              value={request}
              onChange={(e) => setRequest(e.target.value)}
            />
          </div>

          <div className="prompt-row">
            <CopyButton
              className="btn-save"
              label="Copy prompt"
              disabled={!canCopy}
              getText={() => addPrompt(instructions!, request)}
            />
            <span>
              for an LLM that can work with files on this computer. It adds the paper itself.
            </span>
          </div>
          <div className="prompt-row">
            <CopyButton
              className="btn-cancel"
              label="Copy prompt for a chat"
              disabled={!canCopy}
              getText={() => addPromptForChat(instructions!, request)}
            />
            <span>for any other LLM. Paste its reply below.</span>
          </div>

          <div className="mfield">
            <div className="mlabel">Reply with the entry</div>
            <textarea
              className="mono"
              placeholder='{ "title": "...", "authors": ["..."], "year": 2002, "bibtex": "..." }'
              value={reply}
              onChange={(e) => {
                setReply(e.target.value);
                setError('');
              }}
            />
            {error && <div className="merror">{error}</div>}
          </div>
        </div>

        <div className="mactions">
          <button type="button" className="btn-cancel mactions-left" onClick={handleManual}>
            Enter details by hand
          </button>
          <button className="btn-cancel" type="button" onClick={onClose}>
            Close
          </button>
          <button
            disabled={adding || !reply.trim()}
            className="btn-save"
            type="button"
            onClick={handleAdd}
          >
            {adding ? 'Adding…' : 'Add entry'}
          </button>
        </div>
      </div>
    </div>
  );
};
