// Event driven: no polling. Timers exist only for queued work or bounded retries.
export const SYNC_DEBOUNCE_MS = 500;
export const SYNC_COOLDOWN_MS = 15_000;
export const CLOUD_CHECK_COOLDOWN_MS = 60_000;
const RETRY_DELAYS = [30_000, 60_000];

export function createSyncScheduler(options: {
	canRun: () => boolean;
	run: (checkCloud: boolean) => Promise<void | boolean>;
	/** Errors a retry cannot fix, such as a journal over the size limit. */
	isFinal?: (error: unknown) => boolean;
}) {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let pending = false;
	let checkCloud = false;
	/** Opening or returning: nothing to batch, so no debounce. */
	let urgent = false;
	let running = false;
	let stopped = false;
	let failures = 0;
	let nextAttempt = 0;
	let lastCloudCheck = -Infinity;

	const retriesStopped = () => failures > RETRY_DELAYS.length;

	function schedule() {
		clearTimeout(timer);
		if (stopped || running || !pending || retriesStopped()) return;
		// Capped, so a device clock that moves back cannot park the timer.
		const wait = Math.min(nextAttempt - Date.now(), CLOUD_CHECK_COOLDOWN_MS);
		timer = setTimeout(
			() => void flush(),
			Math.max(urgent ? 0 : SYNC_DEBOUNCE_MS, wait),
		);
	}

	async function flush() {
		if (stopped || !options.canRun()) return;
		const check = checkCloud;
		pending = false;
		checkCloud = false;
		urgent = false;
		running = true;
		const previousAttempt = nextAttempt;
		nextAttempt = Date.now() + SYNC_COOLDOWN_MS;
		if (check) lastCloudCheck = Date.now();
		try {
			const requested = await options.run(check);
			if (requested === false) nextAttempt = previousAttempt;
			failures = 0;
		} catch (error) {
			pending = true;
			checkCloud ||= check;
			if (options.isFinal?.(error)) failures = RETRY_DELAYS.length;
			const delay = RETRY_DELAYS[failures++];
			if (delay !== undefined) nextAttempt = Date.now() + delay;
		} finally {
			running = false;
			schedule();
		}
	}

	return {
		defer(check: boolean) {
			pending = true;
			checkCloud ||= check;
			schedule();
		},
		changed() {
			pending = true;
			schedule();
		},
		wake() {
			const elapsed = Date.now() - lastCloudCheck;
			if (
				!retriesStopped() &&
				elapsed >= 0 &&
				elapsed < CLOUD_CHECK_COOLDOWN_MS
			) {
				schedule();
				return;
			}
			failures = 0;
			pending = true;
			checkCloud = true;
			urgent = true;
			schedule();
		},
		resume: () => schedule(),
		/** A manual sync worked: automatic saving may start again. */
		recovered() {
			failures = 0;
			schedule();
		},
		stop() {
			stopped = true;
			clearTimeout(timer);
		},
	};
}
