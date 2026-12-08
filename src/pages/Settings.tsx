import React from "react";
import { useNavigate } from "react-router-dom";
import { Play } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { demoData } from "../utils/study";
import { Button, Card, PageHeader, selectClass } from "../components/common/UI";

export const Settings: React.FC = () => {
  const { data, updateData, replaceData, toast, replaySplash } = useStudy();
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader eyebrow="Workspace Preferences" title="Settings" subtitle="Appearance, interface density, sample workspace data, and launch animation" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <h2 className="text-[14.5px] font-semibold mb-3">Appearance & Theme</h2>
          <div className="flex flex-col gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">Color Theme</label>
              <div className="inline-flex flex-wrap rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5">
                <button
                  type="button"
                  onClick={() =>
                    updateData((prev) => ({ ...prev, prefs: { ...prev.prefs, colorMode: "light", autoTheme: false } }))
                  }
                  className={`px-3 py-1.5 rounded-[6px] text-[12.5px] font-medium cursor-pointer ${
                    data.prefs.colorMode === "light" && !data.prefs.autoTheme
                      ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  Warm Linen (#F6F4EE)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateData((prev) => ({ ...prev, prefs: { ...prev.prefs, colorMode: "dark", autoTheme: false } }))
                  }
                  className={`px-3 py-1.5 rounded-[6px] text-[12.5px] font-medium cursor-pointer ${
                    data.prefs.colorMode === "dark" && !data.prefs.autoTheme
                      ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  Dark Charcoal
                </button>
                <button
                  type="button"
                  onClick={() => updateData((prev) => ({ ...prev, prefs: { ...prev.prefs, autoTheme: true } }))}
                  className={`px-3 py-1.5 rounded-[6px] text-[12.5px] font-medium cursor-pointer ${
                    data.prefs.autoTheme ? "bg-[var(--surface)] text-[var(--text)] shadow-xs" : "text-[var(--text-secondary)]"
                  }`}
                >
                  Day / Night Auto
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">Interface Density</label>
              <select
                value={data.prefs.density}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    prefs: { ...prev.prefs, density: e.target.value as "cozy" | "compact" },
                  }))
                }
                className={selectClass}
              >
                <option value="cozy">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="text-[14.5px] font-semibold mb-2">Workspace Data & Intro</h2>
          <p className="text-[12.5px] text-[var(--text-secondary)] mb-3">
            Populate sample Operating Systems & DBMS notes, tasks, and exams to preview every feature, or replay the Astrivo refresh launch animation.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                replaceData(demoData(data));
                toast("Sample study dataset loaded.");
                navigate("/dashboard");
              }}
            >
              Load Demo Study Workspace
            </Button>
            <Button onClick={replaySplash}>
              <Play className="w-3.5 h-3.5" /> Replay Intro Animation
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
