import { config } from "../config.js";

// Limits how many AI calls run at once so a few users cannot burn the
// per-minute quota in one burst.
let active = 0;
const waiters: (() => void)[] = [];

async function acquire() {
    if (active < config.maxConcurrentAiCalls) {
        active++;
        return;
    }
    await new Promise<void>((resolve) => waiters.push(resolve));
}

function release() {
    const next = waiters.shift();
    if (next) next(); // hand the slot straight to the next waiter
    else active--;
}

export async function limited<T>(fn: () => Promise<T>): Promise<T> {
    await acquire();
    try {
        return await fn();
    } finally {
        release();
    }
}