import fs from "node:fs";
import nodeCrypto from "node:crypto";
import path from "node:path";
import {
  type EvaluatedStationResult,
  TOTAL_GRAMMAR_LEVELS,
  evaluateStationSubmission,
  getStationById,
} from "./german_curriculum";
import { checkIslandContentPolicy } from "./content_policy";
import { sanitizePlainText } from "./security";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_ROOMS = 200;
const MAX_STUDENTS_PER_ROOM = 80;
const ROOM_IDLE_TTL_MS = 1000 * 60 * 60 * 24;
const PERSIST_PATH = path.resolve("/tmp/geminisland_classrooms_v1.json");

export interface ClassroomStudent {
  id: string;
  studentToken: string;
  name: string;
  color: string;
  unlockedLevel: number;
  completedStationIds: string[];
  stationStars: Record<string, number>;
  totalScore: number;
  joinedAt: number;
  lastActiveAt: number;
}

export interface ClassroomRoomSettings {
  slapEnabled: boolean;
}

export interface ClassroomRoom {
  code: string;
  title: string;
  hostToken: string;
  createdAt: number;
  lastActivityAt: number;
  settings?: ClassroomRoomSettings;
  students: Record<string, ClassroomStudent>;
}

export interface PublicClassroomStudent {
  id: string;
  name: string;
  color: string;
  unlockedLevel: number;
  completedStationIds: string[];
  stationStars: Record<string, number>;
  totalScore: number;
  joinedAt: number;
  lastActiveAt: number;
}

export interface PublicClassroomSummary {
  code: string;
  title: string;
  createdAt: number;
  slapEnabled: boolean;
  studentCount: number;
  students: PublicClassroomStudent[];
}

export function normalizeClassCode(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
}

function sanitizeAvatarColor(raw: unknown): string {
  if (typeof raw === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.trim())) {
    return raw.trim().toLowerCase();
  }
  return "#3b82f6";
}

function safeCompareTokens(a: unknown, b: unknown): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const cleanA = a.trim();
  const cleanB = b.trim();
  if (!cleanA || !cleanB) return false;
  const da = nodeCrypto.createHmac("sha256", "cl-tok").update(cleanA).digest();
  const db = nodeCrypto.createHmac("sha256", "cl-tok").update(cleanB).digest();
  return nodeCrypto.timingSafeEqual(da, db);
}

function toPublicStudent(s: ClassroomStudent): PublicClassroomStudent {
  return {
    id: s.id,
    name: s.name,
    color: s.color,
    unlockedLevel: s.unlockedLevel,
    completedStationIds: [...s.completedStationIds],
    stationStars: { ...s.stationStars },
    totalScore: s.totalScore,
    joinedAt: s.joinedAt,
    lastActiveAt: s.lastActiveAt,
  };
}

function toPublicRoom(room: ClassroomRoom): PublicClassroomSummary {
  const students = Object.values(room.students)
    .map(toPublicStudent)
    .sort((a, b) => {
      if (b.unlockedLevel !== a.unlockedLevel) return b.unlockedLevel - a.unlockedLevel;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return a.joinedAt - b.joinedAt;
    });
  return {
    code: room.code,
    title: room.title,
    createdAt: room.createdAt,
    slapEnabled: room.settings?.slapEnabled !== false,
    studentCount: students.length,
    students,
  };
}

export class ClassroomHub {
  private rooms = new Map<string, ClassroomRoom>();
  private onRoomEvent?: (roomCode: string, payload: unknown) => void;

  constructor(options?: { onRoomEvent?: (roomCode: string, payload: unknown) => void }) {
    this.onRoomEvent = options?.onRoomEvent;
    this.loadFromDisk();
  }

  private generateUniqueCode(): string {
    for (let attempt = 0; attempt < 24; attempt++) {
      let code = "";
      const bytes = nodeCrypto.randomBytes(6);
      for (let i = 0; i < 6; i++) {
        code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
      }
      if (!this.rooms.has(code)) return code;
    }
    return `DE${nodeCrypto.randomBytes(2).toString("hex").toUpperCase()}`;
  }

  private pruneExpired(): void {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      if (now - room.lastActivityAt > ROOM_IDLE_TTL_MS) {
        this.rooms.delete(code);
      }
    }
    while (this.rooms.size >= MAX_ROOMS) {
      let oldestCode: string | null = null;
      let oldestTs = Infinity;
      for (const [code, room] of this.rooms.entries()) {
        if (room.lastActivityAt < oldestTs) {
          oldestTs = room.lastActivityAt;
          oldestCode = code;
        }
      }
      if (!oldestCode) break;
      this.rooms.delete(oldestCode);
    }
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(PERSIST_PATH)) return;
      const raw = fs.readFileSync(PERSIST_PATH, "utf8");
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed?.rooms)) return;
      const now = Date.now();
      for (const r of parsed.rooms) {
        if (!r || typeof r.code !== "string" || typeof r.hostToken !== "string") continue;
        if (now - (Number(r.lastActivityAt) || 0) > ROOM_IDLE_TTL_MS) continue;
        const students: Record<string, ClassroomStudent> = {};
        if (r.students && typeof r.students === "object") {
          for (const [sid, sRaw] of Object.entries(r.students as Record<string, Record<string, unknown>>)) {
            if (!sRaw || typeof sRaw !== "object" || typeof sRaw.id !== "string" || typeof sRaw.name !== "string") {
              continue;
            }
            const tok =
              typeof sRaw.studentToken === "string" && sRaw.studentToken.length >= 16
                ? sRaw.studentToken
                : nodeCrypto.randomBytes(16).toString("hex");
            students[sid] = {
              id: sRaw.id,
              studentToken: tok,
              name: sRaw.name,
              color: sanitizeAvatarColor(sRaw.color),
              unlockedLevel: Math.max(1, Math.trunc(Number(sRaw.unlockedLevel) || 1)),
              completedStationIds: Array.isArray(sRaw.completedStationIds)
                ? sRaw.completedStationIds.filter((x): x is string => typeof x === "string")
                : [],
              stationStars:
                sRaw.stationStars && typeof sRaw.stationStars === "object"
                  ? { ...(sRaw.stationStars as Record<string, number>) }
                  : {},
              totalScore: Math.max(0, Math.trunc(Number(sRaw.totalScore) || 0)),
              joinedAt: Number(sRaw.joinedAt) || now,
              lastActiveAt: Number(sRaw.lastActiveAt) || now,
            };
          }
        }
        this.rooms.set(r.code, {
          code: r.code,
          title: typeof r.title === "string" ? r.title : `Deutsch-Klasse ${r.code}`,
          hostToken: r.hostToken,
          createdAt: Number(r.createdAt) || now,
          lastActivityAt: Number(r.lastActivityAt) || now,
          settings: { slapEnabled: r.settings?.slapEnabled !== false },
          students,
        });
      }
    } catch {
      // Ignore corrupt tmp persistence file
    }
  }

  private saveToDisk(): void {
    try {
      const payload = JSON.stringify({
        rooms: Array.from(this.rooms.values()),
      });
      fs.writeFileSync(PERSIST_PATH, payload, "utf8");
    } catch {
      // Non-fatal in read-only environments
    }
  }

  public createRoom(
    rawTitle?: unknown,
    options?: { slapEnabled?: unknown },
  ): {
    room: PublicClassroomSummary;
    hostToken: string;
  } {
    this.pruneExpired();
    const now = Date.now();
    const code = this.generateUniqueCode();
    let title = sanitizePlainText(rawTitle, 42, true) || `Deutsch-Klasse ${code}`;
    const policy = checkIslandContentPolicy(title);
    if (!policy.allowed) {
      title = `Deutsch-Klasse ${code}`;
    }
    const hostToken = nodeCrypto.randomBytes(16).toString("hex");
    const slapEnabled =
      typeof options?.slapEnabled === "boolean" ? options.slapEnabled : true;
    const room: ClassroomRoom = {
      code,
      title,
      hostToken,
      createdAt: now,
      lastActivityAt: now,
      settings: { slapEnabled },
      students: {},
    };
    this.rooms.set(code, room);
    this.saveToDisk();
    return {
      room: toPublicRoom(room),
      hostToken,
    };
  }

  public isSlapEnabled(rawCode: unknown): boolean {
    const code = normalizeClassCode(rawCode);
    if (!code || code === "PUBLIC") return true;
    const room = this.rooms.get(code);
    if (!room) return true;
    return room.settings?.slapEnabled !== false;
  }

  public verifyHostToken(rawCode: unknown, rawHostToken: unknown): boolean {
    const code = normalizeClassCode(rawCode);
    const room = code ? this.rooms.get(code) : undefined;
    if (!room) return false;
    return safeCompareTokens(rawHostToken, room.hostToken);
  }

  public verifyStudentToken(
    rawCode: unknown,
    rawStudentId: unknown,
    rawStudentToken: unknown,
  ): PublicClassroomStudent | null {
    const code = normalizeClassCode(rawCode);
    const room = code ? this.rooms.get(code) : undefined;
    if (!room || typeof rawStudentId !== "string") return null;
    const student = room.students[rawStudentId];
    if (!student) return null;
    if (!safeCompareTokens(rawStudentToken, student.studentToken)) return null;
    return toPublicStudent(student);
  }

  public updateRoomSettings(
    rawCode: unknown,
    rawHostToken: unknown,
    patch: { slapEnabled?: unknown },
  ):
    | { ok: true; room: PublicClassroomSummary }
    | { ok: false; status: number; error: string } {
    const code = normalizeClassCode(rawCode);
    const room = code ? this.rooms.get(code) : undefined;
    if (!room) {
      return { ok: false, status: 404, error: "Classroom session not found." };
    }
    if (!safeCompareTokens(rawHostToken, room.hostToken)) {
      return { ok: false, status: 403, error: "Only the classroom host can change room settings." };
    }
    if (!room.settings) {
      room.settings = { slapEnabled: true };
    }
    if (typeof patch.slapEnabled === "boolean") {
      room.settings.slapEnabled = patch.slapEnabled;
    }
    room.lastActivityAt = Date.now();
    this.saveToDisk();

    const summary = toPublicRoom(room);
    this.onRoomEvent?.(room.code, {
      type: "mp_room_settings",
      roomCode: room.code,
      slapEnabled: summary.slapEnabled,
      room: summary,
    });
    return { ok: true, room: summary };
  }

  public getRoomSummary(rawCode: unknown): PublicClassroomSummary | null {
    const code = normalizeClassCode(rawCode);
    if (!code) return null;
    const room = this.rooms.get(code);
    if (!room) return null;
    return toPublicRoom(room);
  }

  public joinStudent(
    rawCode: unknown,
    params: {
      name?: unknown;
      color?: unknown;
      studentId?: unknown;
      studentToken?: unknown;
    },
  ):
    | { ok: true; student: PublicClassroomStudent; studentToken: string; room: PublicClassroomSummary }
    | { ok: false; status: number; error: string } {
    const code = normalizeClassCode(rawCode);
    if (!code || code.length < 4) {
      return { ok: false, status: 400, error: "Please enter a valid class code." };
    }
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, status: 404, error: `No active class found for code "${code}".` };
    }

    const cleanName = sanitizePlainText(params.name, 16, true);
    if (!cleanName || cleanName.length < 1) {
      return { ok: false, status: 400, error: "Please enter your name to join." };
    }
    const policy = checkIslandContentPolicy(cleanName);
    if (!policy.allowed) {
      return { ok: false, status: 400, error: "Please choose a classroom-friendly name." };
    }

    const now = Date.now();
    const requestedStudentId =
      typeof params.studentId === "string" && /^st-[a-zA-Z0-9_-]{6,32}$/.test(params.studentId)
        ? params.studentId
        : "";
    const color = sanitizeAvatarColor(params.color);

    let student = requestedStudentId ? room.students[requestedStudentId] : undefined;
    if (student) {
      if (!safeCompareTokens(params.studentToken, student.studentToken)) {
        return {
          ok: false,
          status: 403,
          error: "Could not verify player session. Please join with a fresh entry.",
        };
      }
      student.name = cleanName;
      if (params.color) student.color = color;
      student.lastActiveAt = now;
    } else {
      const existingCount = Object.keys(room.students).length;
      if (existingCount >= MAX_STUDENTS_PER_ROOM) {
        return { ok: false, status: 429, error: "This classroom session is full." };
      }
      const studentId = `st-${nodeCrypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
      const studentToken = nodeCrypto.randomBytes(16).toString("hex");
      student = {
        id: studentId,
        studentToken,
        name: cleanName,
        color,
        unlockedLevel: 1,
        completedStationIds: [],
        stationStars: {},
        totalScore: 0,
        joinedAt: now,
        lastActiveAt: now,
      };
      room.students[studentId] = student;
    }

    room.lastActivityAt = now;
    this.saveToDisk();

    const summary = toPublicRoom(room);
    const pubStudent = toPublicStudent(student);
    this.onRoomEvent?.(room.code, {
      type: "classroom_progress",
      code: room.code,
      student: pubStudent,
      room: summary,
    });

    return { ok: true, student: pubStudent, studentToken: student.studentToken, room: summary };
  }

  public updateStudentProfile(
    rawCode: unknown,
    params: {
      studentId: unknown;
      studentToken: unknown;
      name?: unknown;
      color?: unknown;
    },
  ):
    | { ok: true; student: PublicClassroomStudent; room: PublicClassroomSummary }
    | { ok: false; status: number; error: string } {
    const code = normalizeClassCode(rawCode);
    const room = code ? this.rooms.get(code) : undefined;
    if (!room) {
      return { ok: false, status: 404, error: "Classroom session not found." };
    }
    const studentId = typeof params.studentId === "string" ? params.studentId : "";
    const student = room.students[studentId];
    if (!student) {
      return { ok: false, status: 404, error: "Student record not found in this classroom." };
    }
    if (!safeCompareTokens(params.studentToken, student.studentToken)) {
      return { ok: false, status: 403, error: "Invalid student session token." };
    }
    if (params.name !== undefined) {
      const cleanName = sanitizePlainText(params.name, 16, true);
      if (cleanName) {
        const policy = checkIslandContentPolicy(cleanName);
        if (!policy.allowed) {
          return { ok: false, status: 400, error: "Please choose a classroom-friendly name." };
        }
        student.name = cleanName;
      }
    }
    if (params.color !== undefined) {
      student.color = sanitizeAvatarColor(params.color);
    }
    student.lastActiveAt = Date.now();
    room.lastActivityAt = student.lastActiveAt;
    this.saveToDisk();

    const summary = toPublicRoom(room);
    const pubStudent = toPublicStudent(student);
    this.onRoomEvent?.(room.code, {
      type: "classroom_progress",
      code: room.code,
      student: pubStudent,
      room: summary,
    });
    return { ok: true, student: pubStudent, room: summary };
  }

  public submitStationAttempt(
    rawCode: unknown,
    params: {
      studentId: unknown;
      studentToken: unknown;
      stationId: unknown;
      answers: Record<string, unknown>;
    },
  ):
    | {
        ok: true;
        evaluation: EvaluatedStationResult;
        unlockedNextLevel: boolean;
        student: PublicClassroomStudent;
        room: PublicClassroomSummary;
      }
    | { ok: false; status: number; error: string } {
    const code = normalizeClassCode(rawCode);
    const room = code ? this.rooms.get(code) : undefined;
    if (!room) {
      return { ok: false, status: 404, error: "Classroom session not found." };
    }

    const studentId = typeof params.studentId === "string" ? params.studentId : "";
    const student = room.students[studentId];
    if (!student) {
      return { ok: false, status: 404, error: "Student record not found in this classroom." };
    }
    if (!safeCompareTokens(params.studentToken, student.studentToken)) {
      return { ok: false, status: 403, error: "Invalid or expired student session token." };
    }

    const stationId = typeof params.stationId === "string" ? params.stationId : "";
    const station = getStationById(stationId);
    if (!station) {
      return { ok: false, status: 404, error: "Grammar station not found." };
    }

    if (station.level > student.unlockedLevel) {
      return {
        ok: false,
        status: 403,
        error: `Complete Level ${station.level - 1} first to unlock Level ${station.level}.`,
      };
    }

    const evalRes = evaluateStationSubmission(stationId, params.answers || {});
    if (!evalRes.ok) {
      return { ok: false, status: 400, error: evalRes.error };
    }

    const { evaluation } = evalRes;
    const now = Date.now();
    student.lastActiveAt = now;
    room.lastActivityAt = now;

    let unlockedNextLevel = false;
    if (evaluation.passed) {
      if (!student.completedStationIds.includes(station.id)) {
        student.completedStationIds.push(station.id);
      }
      const prevStars = student.stationStars[station.id] || 0;
      if (evaluation.stars > prevStars) {
        student.stationStars[station.id] = evaluation.stars;
      }
      if (station.level >= student.unlockedLevel && student.unlockedLevel < TOTAL_GRAMMAR_LEVELS + 1) {
        const nextUnlock = Math.min(TOTAL_GRAMMAR_LEVELS + 1, station.level + 1);
        if (nextUnlock > student.unlockedLevel) {
          student.unlockedLevel = nextUnlock;
          unlockedNextLevel = true;
        }
      }
    }

    // Recompute total score deterministically from best station stars & passed stations
    let score = 0;
    for (const sid of student.completedStationIds) {
      const stars = student.stationStars[sid] || 1;
      score += 50 + stars * 25;
    }
    student.totalScore = score;
    this.saveToDisk();

    const summary = toPublicRoom(room);
    const pubStudent = toPublicStudent(student);
    this.onRoomEvent?.(room.code, {
      type: "classroom_progress",
      code: room.code,
      student: pubStudent,
      room: summary,
    });

    return {
      ok: true,
      evaluation,
      unlockedNextLevel,
      student: pubStudent,
      room: summary,
    };
  }
}
