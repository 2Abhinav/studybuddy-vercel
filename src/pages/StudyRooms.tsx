import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Copy, Play, Square } from "lucide-react";
import { useStudy } from "../context/StudyContext";
import { syncRoomRequest } from "../services/roomService";
import type { RoomState } from "../types/study";
import { computeXP } from "../utils/study";
import { Badge, Button, Card, PageHeader, inputClass } from "../components/common/UI";

export const StudyRooms: React.FC = () => {
  const { data, toast, timer, memberId, memberName, setMemberName } = useStudy();
  const [searchParams] = useSearchParams();

  const [roomCode, setRoomCode] = useState(
    () => searchParams.get("room")?.trim().toUpperCase() || "NIGHT-OWLS"
  );
  const [topic, setTopic] = useState("Deep Work Session");
  const [chatMsg, setChatMsg] = useState("");
  const [roomData, setRoomData] = useState<RoomState | null>(null);
  const [connected, setConnected] = useState<boolean | null>(null);

  const sendAction = useCallback(
    async (actionPayload: Record<string, unknown> | null = null) => {
      const xp = computeXP(data);
      const status = timer.end ? `Focusing: ${timer.subject}` : timer.pausedLeft ? "Paused" : "Online";
      const body = actionPayload || {
        action: "heartbeat",
        memberId,
        status,
        xp: xp.total,
        level: xp.level,
      };
      const res = await syncRoomRequest({ ...body, code: roomCode, name: memberName });
      if (res.ok && res.room) {
        setRoomData(res.room);
        setConnected(true);
      } else {
        setConnected(false);
      }
    },
    [data, memberId, memberName, roomCode, timer.end, timer.pausedLeft, timer.subject]
  );

  useEffect(() => {
    sendAction();
    const id = setInterval(() => sendAction(), 2500);
    return () => clearInterval(id);
  }, [sendAction]);

  const inviteUrl = `${window.location.origin}/study-rooms?room=${encodeURIComponent(roomCode)}`;
  const members = Object.values(roomData?.members || {}).sort((a, b) => b.xp - a.xp);
  const grpRemSec =
    roomData?.timer && roomData.timer.end > Date.now()
      ? Math.ceil((roomData.timer.end - Date.now()) / 1000)
      : 0;

  return (
    <div>
      <PageHeader
        eyebrow="Collaborative Sessions"
        title="Co-Study Rooms"
        subtitle="Real-time synchronized study sprint timer, member status, and live discussion"
        actions={
          <>
            <Badge tone={connected === true ? "accent" : connected === false ? "danger" : "neutral"}>
              {connected === true ? "Connected" : connected === false ? "Offline" : "Connecting..."}
            </Badge>
            <Button onClick={() => setRoomCode("STUDY-" + Math.random().toString(36).slice(2, 6).toUpperCase())}>
              New Room Code
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                navigator.clipboard.writeText(inviteUrl);
                toast("Invite link copied.");
              }}
            >
              <Copy className="w-3.5 h-3.5" /> Copy Invite Link
            </Button>
          </>
        }
      />

      <Card className="mb-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Your Display Name</label>
            <input value={memberName} onChange={(e) => setMemberName(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Room Code</label>
            <input
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.trim().toUpperCase() || "NIGHT-OWLS")}
              className={`${inputClass} font-mono-tabular`}
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">Shared Sprint Topic</label>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => sendAction({ action: "start_timer", minutes: 25, topic })}>
            <Play className="w-3.5 h-3.5" /> Start 25m Sprint
          </Button>
          <Button onClick={() => sendAction({ action: "start_timer", minutes: 50, topic })}>
            <Play className="w-3.5 h-3.5" /> Start 50m Sprint
          </Button>
          <Button onClick={() => sendAction({ action: "stop_timer" })}>
            <Square className="w-3.5 h-3.5" /> Stop Room Timer
          </Button>
        </div>
      </Card>

      {grpRemSec > 0 && roomData?.timer && (
        <Card className="mb-4 !border-[var(--accent)] !bg-[var(--accent-soft)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13.5px]">
              <strong>Shared Sprint:</strong> {roomData.timer.topic}{" "}
              <span className="text-[var(--text-secondary)]">hosted by {roomData.timer.host}</span>
            </span>
            <span className="font-mono-tabular text-[18px] font-semibold">
              {String(Math.floor(grpRemSec / 60)).padStart(2, "0")}:{String(grpRemSec % 60).padStart(2, "0")}
            </span>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[14.5px] font-semibold">Room Members ({members.length})</h2>
            <Badge className="font-mono-tabular">{roomCode}</Badge>
          </div>
          {members.length ? (
            members.map((m, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-[var(--border)] last:border-b-0">
                <span className="text-[13px]">
                  <strong>#{i + 1} {m.name}</strong>{" "}
                  <span className="text-[var(--text-secondary)]">Lvl {m.level} · {m.status}</span>
                </span>
                <Badge tone="accent" className="font-mono-tabular">{m.xp} XP</Badge>
              </div>
            ))
          ) : (
            <div className="text-[12.5px] text-[var(--text-secondary)]">Waiting for room state from /api/room...</div>
          )}
        </Card>

        <Card>
          <h2 className="text-[14.5px] font-semibold mb-3">Room Activity & Chat</h2>
          <div className="max-h-[240px] overflow-y-auto flex flex-col gap-1.5">
            {(roomData?.cheers || []).length ? (
              (roomData?.cheers || []).slice(-12).reverse().map((c, i) => (
                <div key={i} className="text-[13px] px-2.5 py-1.5 rounded-[6px] bg-[var(--muted-bg)]">
                  {c}
                </div>
              ))
            ) : (
              <div className="text-[12.5px] text-[var(--text-secondary)]">Send a check-in or start a group sprint.</div>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!chatMsg.trim()) return;
            sendAction({ action: "message", text: chatMsg.trim() });
            setChatMsg("");
          }}
          className="flex flex-wrap gap-2"
        >
          <input
            value={chatMsg}
            onChange={(e) => setChatMsg(e.target.value)}
            placeholder="Share a status update or question with the room..."
            className={`${inputClass} flex-1 min-w-[200px]`}
          />
          <Button type="submit" variant="primary">Send</Button>
          <Button type="button" onClick={() => sendAction({ action: "message", prefix: "[Check-in]", text: "Starting next block." })}>
            Check-in
          </Button>
          <Button type="button" onClick={() => sendAction({ action: "message", prefix: "[Focus]", text: "Heads down for 25 minutes." })}>
            Deep Focus
          </Button>
        </form>
      </Card>
    </div>
  );
};
