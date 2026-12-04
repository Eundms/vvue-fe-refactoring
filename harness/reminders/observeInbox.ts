import type {Page} from '@playwright/test';

declare global {
  interface Window {
    observedInboxIds: string[];
  }
}

// Observe a copy of the app's actual SSE response without opening another subscription.
export async function observeInbox(page: Page) {
  await page.addInitScript(() => {
    window.observedInboxIds = [];
    const fetch = window.fetch.bind(window);
    window.fetch = async (...args) => {
      const response = await fetch(...args);
      if (new URL(response.url, location.href).pathname.endsWith('/notify/stream')
          && response.headers.get('content-type')?.includes('text/event-stream')) {
        const reader = response.clone().body!.pipeThrough(new TextDecoderStream()).getReader();
        async function observe() {
          let pending = '';
          for (;;) {
            const {value, done} = await reader.read();
            if (done) return;
            const frames = (pending + value).replace(/\r\n/g, '\n').split('\n\n');
            pending = frames.pop()!;
            for (const frame of frames) {
              const id = frame.match(/^data:\s*(\d+)$/m)?.[1];
              if (id && /^event:\s*inbox$/m.test(frame)) window.observedInboxIds.push(id);
            }
          }
        }
        void observe().catch(() => { /* The browser closes the stream on navigation. */ });
      }
      return response;
    };
  });
}
