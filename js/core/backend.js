import {IS_DEMO} from '../config.js';
// Isolate the teacher's auth session from the persistent anonymous student account.
const teacher=new URL(import.meta.url).searchParams.get('role')==='teacher';
export const backend=IS_DEMO ? (await import('./local.js?v=1.9')).backend : (teacher ? (await import('./firebase.js?role=teacher&v=1.9')).backend : (await import('./firebase.js?v=1.9')).backend);
export {IS_DEMO};
