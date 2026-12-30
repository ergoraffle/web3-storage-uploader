import { createHash } from 'crypto';
import { createRequire } from 'module';
import WinstonLogger from '@rosen-bridge/winston-logger';
import Configs from '../configs';
import { UploadFile } from '../types/types';

/**
 * The ESM entry of @filebase/sdk points to its raw sources, which node fails to
 * parse. Loading the published CJS bundle avoids that broken entry.
 */
const require = createRequire(import.meta.url);
const { ObjectManager } =
  require('@filebase/sdk') as typeof import('@filebase/sdk');

const logger = WinstonLogger.getInstance().getLogger(import.meta.url);

class FilebaseStorage {
  private static instance: FilebaseStorage;
  private readonly objectManager: InstanceType<typeof ObjectManager>;

  private constructor() {
    this.objectManager = new ObjectManager(
      Configs.storageAccessKey,
      Configs.storageSecretKey,
      { bucket: Configs.storageBucket },
    );
  }

  /**
   * @returns a FilebaseStorage instance
   */
  public static getInstance = () => {
    if (!FilebaseStorage.instance)
      throw new Error('Storage object is not instantiated yet');
    return FilebaseStorage.instance;
  };

  /**
   * creates the FilebaseStorage instance
   */
  public static init = () => {
    if (!FilebaseStorage.instance) {
      FilebaseStorage.instance = new FilebaseStorage();
      logger.info('FilebaseStorage object instantiated!');
    }
  };

  /**
   * upload files on IPFS using Filebase
   * @param files list of UploadFile object
   * @returns list of CIDs belong to each file, in the same order
   */
  upload = async (files: UploadFile[]): Promise<string[]> =>
    Promise.all(
      files.map(async (file) => {
        // Overwriting a key unpins its previous content, so the key is derived
        // from the content. It also makes retrying an upload harmless.
        const key = createHash('sha256').update(file.buffer).digest('hex');
        const { cid } = await this.objectManager.upload(
          key,
          file.buffer,
          undefined,
          undefined,
        );
        if (!cid) throw new Error(`Filebase returned no CID for object ${key}`);
        logger.info(
          `File ${file.fileName}, with CID ${cid} uploaded in storage!`,
        );
        return cid;
      }),
    );
}

export default FilebaseStorage;
