import React from "react";
import { useNavigate } from "react-router-dom";
import { Play } from "lucide-react";
import { Button, Card, PageHeader } from "../components/common/UI";
import { DeveloperAboutSection } from "../components/dashboard/DeveloperAboutSection";

export const AboutUs: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader
        title="About Us"
        subtitle="Meet the engineering team building the Astrivo academic workspace"
        actions={
          <Button variant="primary" onClick={() => navigate("/focus")}>
            <Play className="w-4 h-4" /> Start Focus Session
          </Button>
        }
      />

      <Card className="mb-2">
        <h2 className="text-[15px] font-semibold mb-1.5">Our Vision for Astrivo</h2>
        <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
          Astrivo brings structured planning, distraction-free focus timers, note intelligence, spaced-repetition flashcards,
          AI tutoring, and collaborative co-study rooms into one calm academic workspace. Click any photo slot or social
          account pill below to add portraits, update About Me bios, or link GitHub, Instagram, LinkedIn, and Facebook profiles.
        </p>
      </Card>

      <DeveloperAboutSection />
    </div>
  );
};
