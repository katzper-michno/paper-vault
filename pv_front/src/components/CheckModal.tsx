import React from 'react';
import { Instructions, Paper, Problem } from '../types';
import { CopyButton } from './CopyButton';
import { checkPrompt } from '../utils/prompts';

interface CheckModalProps {
  open: boolean;
  problems: Problem[];
  papers: Paper[];
  instructions: Instructions | null;
  onClose: () => void;
}

export const CheckModal: React.FC<CheckModalProps> = ({
  open,
  problems,
  papers,
  instructions,
  onClose,
}) => {
  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  const titles = new Map(papers.map((p) => [p.id, p.title]));
  const groups = new Map<string, Problem[]>();
  for (const problem of problems) {
    const name = problem.id ? (titles.get(problem.id) ?? problem.id) : 'The vault';
    groups.set(name, [...(groups.get(name) ?? []), problem]);
  }

  return (
    <div className={`overlay${open ? ' open' : ''}`} onClick={handleOverlayClick}>
      <div className="modal bibtex-modal">
        <div className="modal-title">Check vault</div>
        <div className="modal-body">
          {problems.length === 0 && <div className="empty-state">Nothing to fix.</div>}
          {[...groups].map(([name, items]) => (
            <div key={name} className="check-group">
              <div className="paper-title">{name}</div>
              {items.map(({ level, message }) => (
                <div key={message} className={`check-item ${level}`}>
                  {message}
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="mactions">
          <button className="btn-cancel" type="button" onClick={onClose}>
            Close
          </button>
          <CopyButton
            className="btn-save"
            label="Copy prompt to fix these"
            disabled={!instructions}
            getText={() => checkPrompt(instructions!)}
          />
        </div>
      </div>
    </div>
  );
};
