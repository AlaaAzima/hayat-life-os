import { safeStorage } from 'electron';
import { AppError } from '../db/errors';

export interface SecretStore {
  isEncryptionAvailable(): boolean;
  encrypt(plainText: string): string;
  decrypt(cipherText: string): string;
}

export class ElectronSecretStore implements SecretStore {
  isEncryptionAvailable(): boolean {
    try {
      return safeStorage.isEncryptionAvailable();
    } catch {
      return false;
    }
  }

  encrypt(plainText: string): string {
    if (!this.isEncryptionAvailable()) {
      throw new AppError(
        'VALIDATION_ERROR',
        'OS secure storage encryption is unavailable; refusing to store an unencrypted API key.',
      );
    }
    return safeStorage.encryptString(plainText).toString('base64');
  }

  decrypt(cipherText: string): string {
    if (!this.isEncryptionAvailable()) {
      throw new AppError('IO_ERROR', 'OS secure storage decryption is unavailable.');
    }
    return safeStorage.decryptString(Buffer.from(cipherText, 'base64'));
  }
}
