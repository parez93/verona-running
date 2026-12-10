const COVER_COUNT = 60;

function coverPath(index: number) {
    return `/images/running/run-${String(index + 1).padStart(2, "0")}.webp`;
}

export function randomEventCover() {
    return coverPath(Math.floor(Math.random() * COVER_COUNT));
}

export function defaultEventCover(eventId: number) {
    return coverPath(Math.abs(eventId) % COVER_COUNT);
}
