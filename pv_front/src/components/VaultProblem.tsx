import React, { useState } from 'react';

interface VaultProblemProps {
  message: string;
  isOldFormat: boolean;
  readOnly: boolean;
  onConvert: () => Promise<void>;
}

/** Shown instead of the papers when the vault can't be read. */
export const VaultProblem: React.FC<VaultProblemProps> = ({
  message,
  isOldFormat,
  readOnly,
  onConvert,
}) => {
  const [converting, setConverting] = useState(false);

  const handleConvert = async () => {
    setConverting(true);
    await onConvert();
    setConverting(false);
  };

  return (
    <div className="empty-state">
      <p>{message}.</p>
      {isOldFormat && !readOnly && (
        <>
          <p>
            Your current vault.json is kept in the vault&apos;s .backups folder. Attached files are
            not changed.
          </p>
          <button className="btn-save" disabled={converting} onClick={handleConvert}>
            {converting ? 'Converting…' : 'Convert vault'}
          </button>
        </>
      )}
    </div>
  );
};
