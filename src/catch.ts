import type { CatchChance, Departure, Status } from "./types";
import { assertNever } from "./utils";

const MARGIN = 4;
const RUN_GAIN = 2;

export function countMinutesBetween(from: Date, to: Date): number {
    return Math.floor((to.getTime() - from.getTime()) / 60000);
}
export function getDepartureTime(status: Status): Date {
    switch (status.kind) {
        case "onTime":
            return status.time;
        case "late":
            return status.expected;
        case "cancelled":
            return status.scheduled;
        default:
            return assertNever(status);
    }
}
export function catchChance(departure: Departure, walkMinutes: number, now: Date): CatchChance | null {
    if (departure.status.kind === "cancelled") return null;
    const minutesLeft = countMinutesBetween(now, getDepartureTime(departure.status));
    if (minutesLeft < 0) return "Missar";
    if (minutesLeft >= walkMinutes + MARGIN) return "Hinner";
    if (minutesLeft >= walkMinutes - RUN_GAIN) return "Spring";
    return "Missar";
}