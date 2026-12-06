import React, { useMemo, useState } from "react";
import { Camera, Edit3 } from "lucide-react";
import { useStudy } from "../../context/StudyContext";
import { compressDataUrl } from "../../services/aiService";
import type { TeamMember } from "../../types/study";
import { DEFAULT_TEAM, safeHref } from "../../utils/study";
import { Badge, Button, Card, Modal, inputClass } from "../common/UI";

const BrandSvg: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "w-3.5 h-3.5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    {children}
  </svg>
);

const GithubIcon: React.FC<{ className?: string }> = ({ className }) => (
  <BrandSvg className={className}>
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </BrandSvg>
);

const InstagramIcon: React.FC<{ className?: string }> = ({ className }) => (
  <BrandSvg className={className}>
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </BrandSvg>
);

const LinkedinIcon: React.FC<{ className?: string }> = ({ className }) => (
  <BrandSvg className={className}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </BrandSvg>
);

const FacebookIcon: React.FC<{ className?: string }> = ({ className }) => (
  <BrandSvg className={className}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </BrandSvg>
);

const SOCIAL_PLATFORMS: Array<{ key: keyof TeamMember["socials"]; label: string; icon: React.FC<{ className?: string }> }> = [
  { key: "github", label: "GitHub", icon: GithubIcon },
  { key: "instagram", label: "Instagram", icon: InstagramIcon },
  { key: "linkedin", label: "LinkedIn", icon: LinkedinIcon },
  { key: "facebook", label: "Facebook", icon: FacebookIcon },
];

export const DeveloperAboutSection: React.FC = () => {
  const { data, updateData, toast } = useStudy();
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [aboutText, setAboutText] = useState("");
  const [gitUrl, setGitUrl] = useState("");
  const [instaUrl, setInstaUrl] = useState("");
  const [linkedUrl, setLinkedUrl] = useState("");
  const [fbUrl, setFbUrl] = useState("");

  const team = useMemo<TeamMember[]>(() => {
    return DEFAULT_TEAM.map((base) => {
      const ov = data.team_profiles?.[base.id] || {};
      return {
        ...base,
        photo: typeof ov.photo === "string" ? ov.photo : base.photo,
        about: typeof ov.about === "string" && ov.about.trim() ? ov.about : base.about,
        socials: { ...base.socials, ...(ov.socials || {}) },
      };
    });
  }, [data.team_profiles]);

  const openEditor = (member: TeamMember) => {
    setEditingMemberId(member.id);
    setPhotoUrl(member.photo || "");
    setAboutText(member.about || "");
    setGitUrl(member.socials.github || "");
    setInstaUrl(member.socials.instagram || "");
    setLinkedUrl(member.socials.linkedin || "");
    setFbUrl(member.socials.facebook || "");
  };

  const handlePhotoUpload = (file?: File) => {
    if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      compressDataUrl(String(rd.result || ""), 480).then((compressed) => {
        setPhotoUrl(compressed);
        toast("Photo ready — click Save Profile.");
      });
    };
    rd.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMemberId) return;
    const base = team.find((m) => m.id === editingMemberId);
    updateData((prev) => ({
      ...prev,
      team_profiles: {
        ...prev.team_profiles,
        [editingMemberId]: {
          photo: photoUrl.trim(),
          about: aboutText.trim() || base?.about || "",
          socials: {
            github: gitUrl.trim(),
            instagram: instaUrl.trim(),
            linkedin: linkedUrl.trim(),
            facebook: fbUrl.trim(),
          },
        },
      },
    }));
    toast(`Updated ${base?.name || "developer"}'s profile.`);
    setEditingMemberId(null);
  };

  const lead = team[0];
  const coDevs = team.slice(1);
  const activeEditMember = team.find((m) => m.id === editingMemberId) || null;

  const renderPhotoSlot = (member: TeamMember, small = false) => (
    <div
      className={`shrink-0 flex flex-col items-center justify-center gap-0.5 overflow-hidden bg-[var(--muted-bg)] text-[var(--accent-ink)] font-semibold ${
        small ? "w-[58px] h-[58px] rounded-[8px]" : "w-[84px] h-[84px] rounded-[10px]"
      } ${member.photo ? "border border-[var(--border)]" : "border border-dashed border-[var(--border-strong)]"}`}
    >
      {member.photo ? (
        <img src={member.photo} alt={member.name} className="w-full h-full object-cover" />
      ) : (
        <>
          <Camera className={`${small ? "w-3.5 h-3.5" : "w-4 h-4"} text-[var(--text-secondary)]`} />
          <span className={`${small ? "text-[13px]" : "text-[17px]"} leading-none tracking-tight`}>
            {member.initials}
          </span>
          {!small && (
            <span className="text-[9px] uppercase tracking-wider text-[var(--text-secondary)]">Photo</span>
          )}
        </>
      )}
    </div>
  );

  const renderSocialRow = (member: TeamMember) => (
    <div className="flex flex-wrap gap-1.5 mt-3">
      {SOCIAL_PLATFORMS.map((p) => {
        const IconComp = p.icon;
        const href = safeHref(member.socials[p.key]);
        if (href) {
          return (
            <a
              key={p.key}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              title={`${member.name} on ${p.label}`}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[8px] border border-[color-mix(in_srgb,var(--accent)_26%,transparent)] bg-[var(--accent-soft)] text-[var(--accent-ink)] text-[12px] font-medium hover:opacity-90"
            >
              <IconComp className="w-3.5 h-3.5" />
              <span>{p.label}</span>
            </a>
          );
        }
        return (
          <button
            key={p.key}
            type="button"
            onClick={() => openEditor(member)}
            title={`Add ${p.label} link for ${member.name}`}
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text)] text-[12px] font-medium cursor-pointer"
          >
            <IconComp className="w-3.5 h-3.5" />
            <span>{p.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <section aria-label="About the Development Team" className="mt-8 pt-6 border-t border-[var(--border)] flex flex-col gap-4">
      <div>
        <h2 className="text-[18px] font-semibold tracking-tight text-[var(--text)]">About the Developers</h2>
        <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
          Built and maintained by the Astrivo engineering team
        </p>
      </div>

      {/* Lead Developer Featured Card */}
      <Card>
        <div className="flex flex-col md:flex-row gap-5 items-start">
          {renderPhotoSlot(lead, false)}
          <div className="flex-1 min-w-0 w-full">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <Badge tone="accent" className="mb-1.5">{lead.role}</Badge>
                <h3 className="text-[18px] font-semibold tracking-tight text-[var(--text)]">{lead.name}</h3>
              </div>
              <Button size="sm" onClick={() => openEditor(lead)}>
                <Edit3 className="w-3.5 h-3.5" /> Edit Photo & Links
              </Button>
            </div>
            <div className="mt-2.5">
              <div className="text-[12px] font-semibold text-[var(--text-secondary)] mb-1">About Me</div>
              <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">{lead.about}</p>
            </div>
            {renderSocialRow(lead)}
          </div>
        </div>
      </Card>

      {/* Co-Developers Grid */}
      <div>
        <div className="text-[12.5px] font-semibold text-[var(--text-secondary)] mb-2.5">Co-Developers</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {coDevs.map((member) => (
            <Card key={member.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    {renderPhotoSlot(member, true)}
                    <div>
                      <Badge className="mb-1">{member.role}</Badge>
                      <h3 className="text-[14.5px] font-semibold text-[var(--text)]">{member.name}</h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Edit ${member.name}`}
                    onClick={() => openEditor(member)}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--muted-bg)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="mt-3">
                  <div className="text-[12px] font-semibold text-[var(--text-secondary)] mb-1">About Me</div>
                  <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">{member.about}</p>
                </div>
              </div>
              {renderSocialRow(member)}
            </Card>
          ))}
        </div>
      </div>

      {/* Team Edit Modal */}
      <Modal
        open={Boolean(activeEditMember)}
        onClose={() => setEditingMemberId(null)}
        title={activeEditMember ? `${activeEditMember.name} — ${activeEditMember.role}` : ""}
        subtitle="Update portrait photo, About Me bio, and social account URLs"
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
              Photo URL or Upload Image
            </label>
            <div className="flex gap-2">
              <input
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder={`/images/${editingMemberId || "member"}.jpg or https://...`}
                className={inputClass}
              />
              <label className="inline-flex items-center justify-center h-[36px] px-3 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] text-[13px] font-medium hover:bg-[var(--muted-bg)] cursor-pointer shrink-0">
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">About Me</label>
            <textarea
              rows={3}
              value={aboutText}
              onChange={(e) => setAboutText(e.target.value)}
              className="w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[13.5px] outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">GitHub URL</label>
              <input value={gitUrl} onChange={(e) => setGitUrl(e.target.value)} placeholder="https://github.com/..." className={inputClass} />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Instagram URL</label>
              <input value={instaUrl} onChange={(e) => setInstaUrl(e.target.value)} placeholder="https://instagram.com/..." className={inputClass} />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">LinkedIn URL</label>
              <input value={linkedUrl} onChange={(e) => setLinkedUrl(e.target.value)} placeholder="https://linkedin.com/in/..." className={inputClass} />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Facebook URL</label>
              <input value={fbUrl} onChange={(e) => setFbUrl(e.target.value)} placeholder="https://facebook.com/..." className={inputClass} />
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-2">
            <Button type="button" onClick={() => setEditingMemberId(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Profile</Button>
          </div>
        </form>
      </Modal>
    </section>
  );
};
