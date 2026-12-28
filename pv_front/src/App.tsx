import React, { useState, useEffect, useRef } from 'react';
import { AuthStatus, Instructions, Paper, PaperFields, Problem } from './types.ts';
import { EditModal } from './components/EditModal';
import { AddPaperModal } from './components/AddPaperModal';
import { ReadOnlyBanner } from './components/ReadOnlyBanner';

import './App.css';
import { Slide, toast, ToastContainer } from 'react-toastify';
import axios from 'axios';
import { VaultPanel } from './components/VaultPanel.tsx';
import { CheckModal } from './components/CheckModal.tsx';
import { VaultProblem } from './components/VaultProblem.tsx';

axios.defaults.withCredentials = true;

const useTheme = () => {
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (localStorage.getItem('theme') as 'light' | 'dark') ?? systemTheme
  );

  useEffect(() => {
    localStorage.setItem('theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return { theme, setTheme };
};

const App: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const toggleTheme = () => setTheme(theme === 'light' ? 'dark' : 'light');

  const SERVER_HOST = import.meta.env.VITE_BACKEND_BASE_URL;

  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    authEnabled: false,
    readOnly: false,
    allowNotes: false,
    allowFiles: false,
  });
  const readOnly = authStatus.authEnabled && authStatus.readOnly;

  const refreshAuthStatus = async (): Promise<void> => {
    try {
      const res = await axios.get<AuthStatus>(`${SERVER_HOST}/auth/status`);
      setAuthStatus(res.data);
    } catch (err: any) {
      console.error('Error fetching auth status:', err);
    }
  };

  useEffect(() => {
    refreshAuthStatus();
  }, []);

  const handleUnlock = async (secret: string): Promise<boolean> => {
    try {
      await axios.post(`${SERVER_HOST}/auth/unlock`, { secret });
      window.location.reload();
      return true;
    } catch (err: any) {
      console.error('Error unlocking full access:', err);
      toast.error(`Error unlocking: ${err.response?.data.message || err}`);
      return false;
    }
  };

  const handleLock = async (): Promise<void> => {
    try {
      await axios.post(`${SERVER_HOST}/auth/lock`);
      window.location.reload();
    } catch (err: any) {
      console.error('Error re-locking:', err);
      toast.error(`Error re-locking: ${err.response?.data.message || err}`);
    }
  };

  const [editingPaper, setEditingPaper] = useState<Paper | null>(null);
  const editingPromise = useRef<{ promise?: Promise<void>; resolve?: () => void }>({});

  const [addChooserOpen, setAddChooserOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const [libraryQuery, setLibraryQuery] = useState('');

  const [savedPapers, setSavedPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [vaultError, setVaultError] = useState<{ message: string; code?: string } | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [checkOpen, setCheckOpen] = useState(false);
  const [instructions, setInstructions] = useState<Instructions | null>(null);

  const refresh = async (): Promise<void> => {
    try {
      const res = await axios.get<Paper[]>(`${SERVER_HOST}/papers`);
      setSavedPapers(res.data);
      setVaultError(null);
    } catch (err: any) {
      console.error('Error fetching papers from the vault:', err);
      setSavedPapers([]);
      setVaultError(err.response?.data ?? { message: "The app's backend can't be reached" });
    } finally {
      setLoading(false);
    }
  };

  const refreshProblems = async (): Promise<void> => {
    try {
      const res = await axios.get<Problem[]>(`${SERVER_HOST}/check`);
      setProblems(res.data);
    } catch {
      setProblems([]); // read-only, or the vault can't be read, which is shown anyway
    }
  };

  const openAddModal = async (): Promise<void> => {
    setAddChooserOpen(true);
    fetchInstructions();
  };

  const openCheckModal = async (): Promise<void> => {
    setCheckOpen(true);
    fetchInstructions();
  };

  // Fetched each time, since the owner may have edited RULES.md.
  const fetchInstructions = async (): Promise<void> => {
    try {
      const res = await axios.get<Instructions>(`${SERVER_HOST}/instructions`);
      setInstructions(res.data);
    } catch (err: any) {
      console.error('Error fetching instructions:', err);
      toast.error(`Error reading AGENTS.md and RULES.md: ${err.response?.data.message || err}`);
    }
  };

  // LLMs change the vault outside the app, so look again when the user returns.
  useEffect(() => {
    refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  useEffect(() => {
    refreshProblems();
  }, [savedPapers]);

  const handleConvert = async (): Promise<void> => {
    try {
      const res = await axios.post<{ converted: number }>(`${SERVER_HOST}/migrate`);
      toast.success(`Converted ${res.data.converted} entries`);
      await refresh();
    } catch (err: any) {
      console.error('Error converting the vault:', err);
      toast.error(`Error converting the vault: ${err.response?.data.message || err}`);
    }
  };

  const handleUndoDelete = async (): Promise<void> => {
    try {
      const res = await axios.post<Paper>(`${SERVER_HOST}/papers/undo-delete`);
      setSavedPapers((prev) => [...prev, res.data]);
      toast.success(`Restored "${res.data.title}"`);
    } catch (err: any) {
      if (err.response?.status === 404) return; // nothing to restore
      console.error('Error restoring paper:', err);
      toast.error(`Error restoring paper: ${err.response?.data.message || err}`);
    }
  };

  const handleRemove = async (id: string): Promise<void> => {
    const removedPaper = savedPapers.find((p) => p.id === id);
    try {
      await axios.delete(`${SERVER_HOST}/papers/${id}`);
      setSavedPapers((prev) => prev.filter((p) => p.id !== id));
      toast.success(
        <span>
          Removed "{removedPaper?.title ?? 'paper'}".{' '}
          <button className="toast-undo-btn" onClick={() => handleUndoDelete()}>
            Undo
          </button>{' '}
          <span className="toast-hint">(Ctrl+Z)</span>
        </span>
      );
    } catch (err: any) {
      console.error('Error deleting paper:', err);
      toast.error(`Error deleting paper ${err.response?.data.message || err}`);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (readOnly) return;
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isEditingText = tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable;
      if (isEditingText) return;

      e.preventDefault();
      handleUndoDelete();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [readOnly]);

  const handleAdd = async (entry: unknown): Promise<boolean> => {
    try {
      const res = await axios.post<Paper>(`${SERVER_HOST}/papers`, entry);
      setSavedPapers((prev) => [...prev, res.data]);
      toast.success(`Added "${res.data.title}" to the vault`);
      return true;
    } catch (err: any) {
      console.error('Error adding paper:', err);
      toast.error(`Error adding paper: ${err.response?.data.message || err}`);
      return false;
    }
  };

  const handleSaveManual = async (_id: string | null, values: PaperFields): Promise<void> => {
    if (await handleAdd(values)) setAddModalOpen(false);
  };

  // Sends only the changed fields, so that it can't undo what an LLM changed meanwhile.
  const updatePaper = async (id: string, changes: Partial<PaperFields>): Promise<boolean> => {
    try {
      const res = await axios.patch<Paper>(`${SERVER_HOST}/papers/${id}`, changes);
      setSavedPapers((prev) => prev.map((p) => (p.id === id ? res.data : p)));
      return true;
    } catch (err: any) {
      console.error('Error updating paper:', err);
      toast.error(`Error updating paper: ${err.response?.data.message || err}`);
      return false;
    }
  };

  const handleEdit = async (paperId: string): Promise<void> => {
    const paperToEdit = savedPapers.filter((p) => p.id === paperId)[0];
    const deferred: { promise?: Promise<void>; resolve?: () => void } = {};
    deferred.promise = new Promise((res, _) => {
      deferred.resolve = res;
    });
    editingPromise.current = deferred;
    setEditingPaper(paperToEdit);
    return editingPromise.current.promise;
  };

  const handleSaveEdit = async (id: string | null, values: PaperFields): Promise<void> => {
    if (!id || !editingPaper) return;

    const changes = Object.fromEntries(
      Object.entries(values).filter(
        ([field, value]) =>
          JSON.stringify(value) !== JSON.stringify(editingPaper[field as keyof PaperFields] ?? '')
      )
    );
    if (await updatePaper(id, changes)) handleCloseModal();
  };

  const handleCloseModal = () => {
    setEditingPaper(null);
    editingPromise.current.resolve!();
    editingPromise.current = {};
  };

  const handleUpdateNote = async (id: string, note: string | undefined): Promise<void> => {
    await updatePaper(id, { note: note ?? '' });
  };

  const handleResolveReview = async (id: string): Promise<void> => {
    await updatePaper(id, { review: '' });
  };

  const handleAddFile = async (paperId: string, file: File): Promise<void> => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await axios.post<{ name: string }>(
        `${SERVER_HOST}/papers/${paperId}/files`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      const fileName = res.data.name;

      setSavedPapers((prev) =>
        prev.map((p: Paper) =>
          p.id === paperId
            ? {
                ...p,
                files: [...p.files, fileName],
              }
            : p
        )
      );
    } catch (err: any) {
      console.error('Error adding file:', err);
      toast.error(`Error adding file: ${err.response?.data.message || err}`);
    }
  };

  const handleRemoveFile = async (paperId: string, fileName: string): Promise<void> => {
    try {
      const encodedName = encodeURIComponent(fileName);
      await axios.delete(`${SERVER_HOST}/papers/${paperId}/files/${encodedName}`);

      setSavedPapers((prev) =>
        prev.map((p: Paper) =>
          p.id === paperId
            ? {
                ...p,
                files: p.files.filter((name) => name !== fileName),
              }
            : p
        )
      );
    } catch (err: any) {
      console.error('Error removing file:', err);
      toast.error(`Error removing file: ${err.response?.data.message || err}`);
    }
  };

  const handleOpenFile = async (paperId: string, fileName: string): Promise<void> => {
    const encodedName = encodeURIComponent(fileName);
    window.open(
      `${SERVER_HOST}/papers/${paperId}/files/${encodedName}/open`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div id="root" className={theme === 'dark' ? 'dark' : ''}>
      <div className="app">
        <ReadOnlyBanner
          authEnabled={authStatus.authEnabled}
          readOnly={readOnly}
          onUnlock={handleUnlock}
          onLock={handleLock}
        />
        <div className="main">
          {/* ── Sidebar ── */}
          <div className="sidebar">
            <button
              className={`theme-toggle${theme === 'dark' ? ' dark' : ''}`}
              onClick={toggleTheme}
              title="Toggle light/dark mode"
              aria-label="Toggle light/dark mode"
              role="switch"
              aria-checked={theme === 'dark'}
            >
              <span className="theme-toggle-thumb">{theme === 'dark' ? '☽' : '☀'}</span>
            </button>
          </div>

          {/* ── Vault column ── */}
          <VaultPanel
            savedPapers={loading ? undefined : savedPapers}
            searchQuery={libraryQuery}
            onSearchChange={setLibraryQuery}
            filterQuery={libraryQuery.toLowerCase()}
            problemCount={problems.length}
            notice={
              vaultError && (
                <VaultProblem
                  message={vaultError.message}
                  isOldFormat={vaultError.code === 'old-format'}
                  readOnly={readOnly}
                  onConvert={handleConvert}
                />
              )
            }
            onCheck={openCheckModal}
            onAddPaper={openAddModal}
            onDelete={handleRemove}
            onEdit={handleEdit}
            onUpdateNote={handleUpdateNote}
            onResolveReview={handleResolveReview}
            onAddFile={handleAddFile}
            onRemoveFile={handleRemoveFile}
            onOpenFile={handleOpenFile}
            readOnly={readOnly}
          />
        </div>
      </div>

      <EditModal
        open={!!editingPaper}
        paper={editingPaper}
        onClose={handleCloseModal}
        onSave={handleSaveEdit}
      />
      <EditModal
        open={addModalOpen}
        paper={null}
        onClose={() => setAddModalOpen(false)}
        onSave={handleSaveManual}
      />
      <AddPaperModal
        open={addChooserOpen}
        onClose={() => setAddChooserOpen(false)}
        onManual={() => setAddModalOpen(true)}
        instructions={instructions}
        onAddEntry={handleAdd}
      />
      <CheckModal
        open={checkOpen}
        problems={problems}
        papers={savedPapers}
        instructions={instructions}
        onClose={() => setCheckOpen(false)}
      />

      <ToastContainer
        position="bottom-left"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick={false}
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
        transition={Slide}
      />
    </div>
  );
};

export default App;
