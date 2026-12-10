// Runs the app's reader (document.ts, copied unchanged from mobile/src/reader)
// inside a sandboxed <iframe> on the website. The reader talks to its host
// through window.ReactNativeWebView.postMessage; here that becomes a
// postMessage to the parent page, and the page's calls (step, setMarks...)
// arrive as messages instead of injected JavaScript.
//
// Keep model.ts, document.ts and pdfjsBundle.ts in step with the mobile
// copies: they are the same reader on both platforms.
import { buildReaderHtml, type ReaderSource } from "./document";
import type { ReaderNotebook } from "./model";

// Only these reader methods may be called from the page.
export const READER_METHODS = ["goToPage", "step", "setZoom", "setFit", "setMarks", "setTheme", "setMode", "clearSelection"] as const;
export type ReaderMethod = (typeof READER_METHODS)[number];

const BRIDGE = `<script>
window.ReactNativeWebView={postMessage:function(d){parent.postMessage({vpReader:d},'*');}};
(function(){
var allowed=${JSON.stringify(READER_METHODS)};
window.addEventListener('message',function(e){
 if(e.source!==parent)return;var m=e.data;
 if(!m||allowed.indexOf(m.vpCall)<0||!window.reader||typeof window.reader[m.vpCall]!=='function')return;
 if(m.hasArg)window.reader[m.vpCall](m.arg);else window.reader[m.vpCall]();
});
// Desktop: arrow keys and Page Up/Down turn pages while the book has focus.
document.addEventListener('keydown',function(e){
 if(!window.reader)return;
 if(e.key==='ArrowRight'||e.key==='PageDown')window.reader.step(1);
 else if(e.key==='ArrowLeft'||e.key==='PageUp')window.reader.step(-1);
 else return;
 e.preventDefault();
});
})();
</script>`;

export function buildWebReaderHtml(source: ReaderSource, page: number, notebook: ReaderNotebook, reducedMotion: boolean) {
  const html = buildReaderHtml(source, page, notebook, reducedMotion);
  // The bridge must exist before the reader's first script runs.
  return html.replace('<meta charset="utf-8">', `<meta charset="utf-8">${BRIDGE}`);
}
