// OpenQCore emoji v1.3.0. This file comes from the emoji library (openqcore-symbols/emoji): change it there, then run its sync.
export interface Entry { draw(t: number, p: number): void; dur: number; label: string; kind: string; name?: string; hex?: string; p: number }
export interface IndexEntry { char: string; label: string; group: string; tab: number; codes: string[]; tags: string; toned: boolean; hex: string }
export interface Piece { char: string; power: number; raw: string }
export function parse(text: string): (string | Piece)[];
export function powerOf(char: string, times?: number): number;
export function onlyEmoji(text: string): number;
export function atStep(char: string, step: number): string;
export function stepOf(power: number): number;
export function withTone(char: string, tone: number): string;
export function words(char: string, power: number): string;
export function labelOf(char: string): string;
export function typed(text: string): string;
export function search(query: string, max?: number): IndexEntry[];
export function setLoader(load: (path: string) => unknown): void;
export function getIndex(): { tabs: string[]; list: IndexEntry[] } | undefined;
export function loadIndex(): Promise<unknown>;
export function entry(char: string): Entry | null;
export function find(char: string): Promise<Entry | null>;
export function frame(e: Entry, t: number, p: number, id: string): { svg: string };
