import React from "react";
import { Download } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { downloadJsonBackup, pullCloudData, pushCloudData } from "../services/syncService";
import { ensureDefaults } from "../utils/study";
import { Button, Card, PageHeader, inputClass } from "../components/common/UI";

export const Backup: React.FC = () => {
  const { data, replaceData, cloudSyncId, setCloudSyncId, toast, setNotesText, setActiveNotebook } = useStudy();

  return (
    <div>
      <PageHeader eyebrow="Data Portability" title="Backup & Import" subtitle="Export local JSON backups, restore saved study data, or sync via Supabase ID" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <h2 className="text-[14.5px] font-semibold mb-2">Local JSON Backup</h2>
          <p className="text-[12.5px] text-[var(--text-secondary)] mb-3">
            Compatible with existing <code>study_data.json</code> exports containing all sessions, tasks, quizzes, notebooks, and flashcards.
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
          <h2 className="text-[14.5px] font-semibold mb-2">Cloud Sync & Reset</h2>
          <p className="text-[12.5px] text-[var(--text-secondary)] mb-3">
            Optional remote synchronization via <code>/api/sync</code> when Supabase is configured.
          </p>
          <div className="flex gap-2 mb-4">
            <input
              value={cloudSyncId}
              onChange={(e) => setCloudSyncId(e.target.value)}
              placeholder="Sync Profile ID"
              className={inputClass}
            />
            <Button
              onClick={async () => {
                if (!cloudSyncId.trim()) return toast("Enter a Sync ID.");
                try {
                  const res = await pullCloudData(cloudSyncId.trim());
                  if (!res.cloud) return toast("Cloud sync unavailable (Supabase env vars not set).");
                  if (res.data) {
                    replaceData(res.data, false);
                    toast("Restored profile from cloud.");
                  } else toast("No cloud profile found for this ID.");
                } catch {
                  toast("Could not reach /api/sync.");
                }
              }}
            >
              Pull
            </Button>
            <Button
              onClick={async () => {
                if (!cloudSyncId.trim()) return toast("Enter a Sync ID.");
                const res = await pushCloudData(cloudSyncId.trim(), data);
                toast(res.cloud ? "Synced to cloud." : "Saved locally.");
              }}
            >
              Push
            </Button>
          </div>
          <Button
            variant="danger"
            onClick={() => {
              if (!window.confirm("Reset all locally stored sessions, tasks, and notebooks?")) return;
              replaceData(ensureDefaults({}));
              setNotesText("");
              setActiveNotebook("(Scratchpad)");
              toast("Workspace reset.");
            }}
          >
            Reset All Local Data
          </Button>
        </Card>
      </div>
    </div>
  );
};
