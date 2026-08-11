import { Writable } from 'node:stream';

import { docker } from './dockerClient.js';
import { shq } from './util.js';

/**
 * 在容器内执行一条 shell 命令（非交互）。
 * 通过 dockerode exec 启动，非 TTY 模式下使用 8 字节帧头解复用 stdout/stderr。
 */
export async function execInContainer(container, command, { workdir } = {}) {
  const cmd = workdir ? `cd ${shq(workdir)} 2>/dev/null; ${command}` : command;
  const exec = await docker.getContainer(container).exec({
    Cmd: ['sh', '-c', cmd],
    AttachStdout: true,
    AttachStderr: true,
    Tty: false,
  });

  const stream = await exec.start({});
  const { stdout, stderr } = await demux(stream);

  let exitCode = null;
  try {
    const info = await exec.inspect();
    exitCode = info.ExitCode ?? null;
  } catch {
    // inspect 失败不阻断结果
  }
  return { exitCode, stdout, stderr };
}

/** 将 dockerode exec 的非 TTY 多路复用流解为 stdout / stderr 文本 */
export function demux(stream) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';
    const out = new Writable({
      write(chunk, _enc, cb) {
        stdout += chunk.toString('utf8');
        cb();
      },
    });
    const err = new Writable({
      write(chunk, _enc, cb) {
        stderr += chunk.toString('utf8');
        cb();
      },
    });

    docker.modem.demuxStream(stream, out, err);
    stream.on('end', () => resolve({ stdout, stderr }));
    stream.on('error', reject);
  });
}

/** POST /api/exec 使用：返回可直接序列化的结果 */
export async function runCommand({ container, workdir, command }) {
  if (!container || typeof command !== 'string' || !command.trim()) {
    throw new Error('缺少 container 或 command');
  }
  const result = await execInContainer(container, command, { workdir });
  return {
    exitCode: result.exitCode,
    stdout: result.stdout,
    stderr: result.stderr,
  };
}
