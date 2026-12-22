// The page's half of «Проверить превью» (E1a): six small public pictures of a Cloudflare edge, one after another over the
// connection the browser keeps to that server — a line that lets only the first kilobytes of a connection through hangs
// on the second or the third. A plain `<img>`: no right to the site, no change of the pages' policy, and no address of a
// chat's picture. A hung picture gives no event for 26–29 s, so each has a time of its own.

import type { ImageProbe } from '@cg/core/application/pages';

const PICTURES = 6;
const PICTURE_MS = 8000;

export async function probeImages(win: Window, origin: string): Promise<ImageProbe> {
  const run = Date.now();
  for (let loaded = 0; loaded < PICTURES; loaded += 1) {
    const image = win.document.createElement('img');
    image.referrerPolicy = 'no-referrer';
    const ended = await new Promise<ImageProbe['ended']>((resolve) => {
      const timer = win.setTimeout(() => resolve('stall'), PICTURE_MS);
      const say = (outcome: ImageProbe['ended']) => (): void => {
        win.clearTimeout(timer);
        resolve(outcome);
      };
      image.onload = say('ok');
      image.onerror = say('error');
      // A number of this run: the browser's own copy must not answer for the network.
      image.src = `${origin}/cdn-cgi/images/spinner.gif?cg=${run}${loaded}`;
    });
    image.onload = null;
    image.onerror = null;
    // What hung lets go of its connection.
    if (ended !== 'ok') {
      image.removeAttribute('src');
      return { asked: PICTURES, loaded, ended };
    }
  }
  return { asked: PICTURES, loaded: PICTURES, ended: 'ok' };
}
