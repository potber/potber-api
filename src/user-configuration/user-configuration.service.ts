import { Injectable } from '@nestjs/common';
import { userConfigurationExceptions } from './config/user-configuration.exceptions';
import {
  UserConfigurationResource,
  UserConfigurationWriteResource,
} from './resources/user-configuration.resource';
import {
  StoredUserConfiguration,
  UserConfigurationStore,
} from './user-configuration.store';

@Injectable()
export class UserConfigurationService {
  constructor(private readonly store: UserConfigurationStore) {}

  async find(userId: string): Promise<UserConfigurationResource> {
    this.ensureConfigured();
    const configuration = await this.store.find(userId);
    if (!configuration) {
      throw userConfigurationExceptions.find.notFound;
    }
    return this.toResource(configuration);
  }

  async write(
    userId: string,
    value: UserConfigurationWriteResource,
  ): Promise<UserConfigurationResource> {
    this.ensureConfigured();
    const result = await this.store.write(userId, value);
    if (result.status === 'conflict') {
      throw userConfigurationExceptions.write.conflict;
    }
    return this.toResource(result.configuration);
  }

  async delete(userId: string): Promise<void> {
    this.ensureConfigured();
    await this.store.delete(userId);
  }

  private ensureConfigured() {
    if (!this.store.configured) {
      throw userConfigurationExceptions.find.notConfigured;
    }
  }

  private toResource(
    configuration: StoredUserConfiguration,
  ): UserConfigurationResource {
    return {
      version: configuration.version,
      iv: configuration.iv,
      ciphertext: configuration.ciphertext,
      revision: configuration.revision,
      updatedAt: configuration.updatedAt,
    };
  }
}
