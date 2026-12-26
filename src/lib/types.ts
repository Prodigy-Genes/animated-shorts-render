import type React from "react";

export type Word = { w: string; start: number; end: number; from: number; to: number };
export type Caption = { from: number; to: number; words: { w: string; from: number }[] };
export type Timeline = { fps: number; frames: number; words: Word[]; lines?: number[]; captions?: Caption[] };
export type Video = { component: React.FC; frames: number };
