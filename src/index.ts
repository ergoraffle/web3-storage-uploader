import './bootstrap';
import { initApiServer } from './jobs/apiServer';
import FilebaseStorage from './storage/filebaseStorage';

/**
 * initialize services
 */
const initService = async () => {
  FilebaseStorage.init();
  await initApiServer();
};

initService().then(() => null);
