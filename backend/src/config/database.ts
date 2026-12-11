import mongoose from 'mongoose';
import dns from 'node:dns';
import { env } from './env';
import { getCachedMongodBinaryPath } from '../utils/mongoBinary';

let memoryServerInstance: { stop: () => Promise<boolean | void>; getUri: () => string } | null = null;

export async function connectDatabase(): Promise<void> {
  // Configure DNS servers
  dns.setServers([
    '1.1.1.1',
    '8.8.8.8'
  ]);


  mongoose.set('strictQuery', true);

  let connectionUri = env.MONGODB_URI;

  if (env.USE_IN_MEMORY_DB || (!connectionUri && env.NODE_ENV !== 'production')) {
    if (!connectionUri) {
      console.warn(
        '[Database] MONGODB_URI is not set. Starting ephemeral in-memory MongoDB for local development/testing.'
      );
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const systemBinary = getCachedMongodBinaryPath();
    const server = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined
    );
    memoryServerInstance = server;
    connectionUri = server.getUri();
  }

  if (!connectionUri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }

  await mongoose.connect(connectionUri, {
    autoIndex: true,
  });

  console.log(`[Database] Connected to MongoDB (${env.USE_IN_MEMORY_DB || !env.MONGODB_URI ? 'in-memory' : 'configured URI'})`);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}
