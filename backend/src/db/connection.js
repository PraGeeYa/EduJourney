import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

mongoose.set('strictQuery', true);

export async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('MONGO_URI is missing in backend/.env');
    process.exit(1);
  }
  // Node's built-in resolver can fail SRV lookups on some Windows/ISP DNS
  // setups (querySrv ENOTFOUND) even when the OS resolves them fine.
  // Use public DNS for mongodb+srv URIs; override with DNS_SERVERS=ip1,ip2.
  if (uri.startsWith('mongodb+srv://')) {
    const servers = (process.env.DNS_SERVERS || '8.8.8.8,1.1.1.1')
      .split(',').map((s) => s.trim()).filter(Boolean);
    dns.setServers(servers);
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}

export const { ObjectId } = mongoose.Types;
export const isId = (v) => mongoose.isValidObjectId(v) && String(new mongoose.Types.ObjectId(String(v))) === String(v);
