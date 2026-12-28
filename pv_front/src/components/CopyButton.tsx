import React, { useState } from 'react';
import { copyToClipboard } from '../utils/copy-to-clipboard';

interface CopyButtonProps {
  label: string;
  getText: () => string;
  className: string;
  disabled?: boolean;
}

export const CopyButton: React.FC<CopyButtonProps> = ({ label, getText, className, disabled }) => {
  const [copied, setCopied] = useState(false);

  const handleClick = () => {
    copyToClipboard(Promise.resolve(getText()));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button type="button" disabled={disabled || copied} className={className} onClick={handleClick}>
      {copied ? '✓ Copied' : label}
    </button>
  );
};
