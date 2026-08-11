import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  configureDockerConnection,
  getDockerConnection,
  isDockerConnected,
} from './dockerConnection';

describe('dockerConnection', () => {
  beforeEach(() => configureDockerConnection(null));
  afterEach(() => configureDockerConnection(null));

  it('configure 建立连接并持久化到 localStorage', () => {
    configureDockerConnection({ container: 'gs-dev', workdir: '/workspace', shell: 'sh' });
    expect(isDockerConnected()).toBe(true);
    expect(getDockerConnection()).toEqual({ container: 'gs-dev', workdir: '/workspace', shell: 'sh' });
    expect(localStorage.getItem('gs:docker:connection')).toContain('"container":"gs-dev"');
  });

  it('传 null 断开连接并清除存储', () => {
    configureDockerConnection({ container: 'gs-dev', workdir: '/workspace', shell: 'sh' });
    configureDockerConnection(null);
    expect(isDockerConnected()).toBe(false);
    expect(getDockerConnection()).toBeNull();
    expect(localStorage.getItem('gs:docker:connection')).toBeNull();
  });
});
