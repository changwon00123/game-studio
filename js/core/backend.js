import {IS_DEMO} from '../config.js?v=2.3.1';
// Isolate the teacher's auth session from the persistent anonymous student account.
const teacher=new URL(import.meta.url).searchParams.get('role')==='teacher';
export const backend=IS_DEMO ? (await import('./local.js?v=2.3.1')).backend : (teacher ? (await import('./firebase.js?role=teacher&v=2.3.1')).backend : (await import('./firebase.js?v=2.3.1')).backend);
export {IS_DEMO};
