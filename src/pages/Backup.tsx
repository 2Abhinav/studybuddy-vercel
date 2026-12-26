import React, { useState } from "react";
import { CheckCircle2, Cloud, Download, RefreshCw } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { loadRemoteStudyState, saveRemoteStudyState } from "../services/authService";
import { downloadJsonBackup } from "../services/syncService";
import { ensureDefaults } from "../utils/study";
import { Badge, Button, Card, PageHeader, inputClass } from "../components/common/UI";

export const Backup: React.FC = () => {
  const { data, replaceData, toast, setNotesText, setActiveNotebook, authUser, dbPersistent } = useStudy();
  const [syncing, setSyncing] = useState(false);

  return (
    <div>
      <PageHeader
        eyebrow="Data Portability"
        title="Backup & Import"
        subtitle="Export JSON backups, restore saved study data, or sync with your Astrivo cloud account"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <h2 className="text-[14.5px] font-semibold mb-2">Local JSON Backup</h2>
          <p className="text-[12.5px] text-[var(--text-secondary)] mb-3">
            Download portable <code>study_data.json</code> snapshots containing all sessions, tasks, quizzes, VTU grades, notebooks, and flashcards.
          </p>
          <div className="flex flex-col gap-3">
            <Button
              variant="primary"
              onClick={() => {
                downloadJsonBackup(data);
                toast("Exported study_data.json.");
              }}
            >
              <Download className="w-4 h-4" /> Export study_data.json
            </Button>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Import Backup (.json)</label>
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const parsed = ensureDefaults(JSON.parse(await f.text()));
                    replaceData(parsed);
                    toast("Imported study_data.json.");
                  } catch {
                    toast("Invalid JSON backup file.");
                  }
                }}
                className={`${inputClass} !pt-1.5`}
              />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-[14.5px] font-semibold flex items-center gap-2">
              <Cloud className="w-4 h-4 text-[var(--accent)]" /> Astrivo Cloud Sync
            </h2>
            <Badge tone={authUser ? "accent" : "neutral"}>
              {authUser ? (
                <>
                  <CheckCircle2 className="w-3 h-3" /> {dbPersistent ? "Turso Live Sync" : "Cloud Connected"}
                </>
              ) : (
                "Local Only"
              )}
            </Badge>
          </div>
          <p className="text-[12.5px] text-[var(--text-secondary)] mb-4">
            {authUser
              ? `Signed in as ${authUser.email}. Every note, VTU grade, task, and flashcard automatically syncs to your encrypted Astrivo account.`
              : "Sign in to enable automatic encrypted cloud synchronization across devices."}
          </p>
          <div className="flex flex-wrap gap-2 mb-4">
            <Button
              disabled={syncing || !authUser}
              onClick={async () => {
                if (!authUser) return;
                setSyncing(true);
                try {
                  await saveRemoteStudyState(data);
                  toast("Synced local workspace to Astrivo cloud.");
                } catch {
                  toast("Could not reach cloud sync right now.");
                } finally {
                  setSyncing(false);
                }
              }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} /> Push to Cloud
            </Button>
            <Button
              disabled={syncing || !authUser}
              onClick={async () => {
                if (!authUser) return;
                setSyncing(true);
                try {
                  const remote = await loadRemoteStudyState();
                  replaceData(remote.data, false);
                  toast("Pulled latest workspace from Astrivo cloud.");
                } catch {
                  toast("Could not load cloud backup.");
                } finally {
                  setSyncing(false);
                }
              }}
            >
              Pull from Cloud
            </Button>
          </div>
          <Button
            variant="danger"
            onClick={() => {
              if (!window.confirm("Reset all stored sessions, tasks, and notebooks in this workspace?")) return;
              replaceData(ensureDefaults({}));
              setNotesText("");
              setActiveNotebook("(Scratchpad)");
              toast("Workspace reset.");
            }}
          >
            Reset Workspace Data
          </Button>
        </Card>
      </div>
    </div>
  );
};
