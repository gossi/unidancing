// Admin entry point. CMS_MANUAL_INIT is set in manual-init.js so the bundle
// does not auto-initialize; this registers nothing (no custom field types for
// unidancing) and just starts the CMS.
import { init } from './sveltia/index.js';

void init();
