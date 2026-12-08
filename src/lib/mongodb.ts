import { MongoClient, Db, Collection } from 'mongodb';
import { IChannel, ICategory, ICountry, IMovie, ISeries } from './types';

const DEFAULT_DEV_MONGODB_URI = 'mongodb://localhost:27019/moviemania';

function resolveMongoUri(): string {
  const configured = process.env.MONGODB_URI?.trim();
  if (configured) return configured;

  const isProdRuntime =
    process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build';
  if (isProdRuntime) {
    throw new Error('[MongoDB] MONGODB_URI environment variable is required in production.');
  }
  return DEFAULT_DEV_MONGODB_URI;
}

let cachedClient: MongoClient | null = null;
let connectPromise: Promise<MongoClient> | null = null;
let indexesEnsured = false;

export async function getMongoClient(): Promise<MongoClient> {
  if (cachedClient) return cachedClient;
  if (!connectPromise) {
    const uri = resolveMongoUri();
    const client = new MongoClient(uri, {
      maxPoolSize: 20,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 2500,
      connectTimeoutMS: 3000,
    });
    connectPromise = client.connect()
      .then((c) => {
        cachedClient = c;
        console.log('[MongoDB] Connected successfully.');
        return c;
      })
      .catch((err) => {
        connectPromise = null;
        cachedClient = null;
        console.warn('[MongoDB] Cluster unreachable; falling back gracefully.');
        throw err;
      });
  }
  return connectPromise;
}

export async function getDb(): Promise<Db> {
  const mongoClient = await getMongoClient();
  return mongoClient.db();
}

export async function getChannelsCollection(): Promise<Collection<IChannel>> {
  const db = await getDb();
  return db.collection<IChannel>('channels');
}

export async function getCategoriesCollection(): Promise<Collection<ICategory>> {
  const db = await getDb();
  return db.collection<ICategory>('categories');
}

export async function getCountriesCollection(): Promise<Collection<ICountry>> {
  const db = await getDb();
  return db.collection<ICountry>('countries');
}

export async function getMoviesCollection(): Promise<Collection<IMovie>> {
  const db = await getDb();
  return db.collection<IMovie>('movies');
}

export async function getSeriesCollection(): Promise<Collection<ISeries>> {
  const db = await getDb();
  return db.collection<ISeries>('series');
}

export async function ensureIndexes(force = false): Promise<void> {
  if (indexesEnsured && !force) return;
  try {
    const db = await getDb();
    const channels = db.collection('channels');
    await Promise.all([
      channels.createIndex({ id: 1 }, { unique: true }),
      channels.createIndex({ country: 1 }),
      channels.createIndex({ categories: 1 }),
      channels.createIndex({ is_nsfw: 1 }),
      channels.createIndex({ 'streams.0': 1 }),
      channels.createIndex({ is_nsfw: 1, online: 1, country: 1, is_verified: -1, name: 1 }),
      channels.createIndex({ is_nsfw: 1, online: 1, categories: 1, is_verified: -1, name: 1 }),
      channels.createIndex(
        { name: 'text', alt_names: 'text', id: 'text' },
        { weights: { name: 10, alt_names: 5, id: 2 }, default_language: 'none' }
      ),
    ]);

    const movies = db.collection('movies');
    await Promise.all([
      movies.createIndex({ id: 1 }, { unique: true }),
      movies.createIndex({ rating: -1 }),
      movies.createIndex({ year: -1 }),
      movies.createIndex({ genres: 1, rating: -1 }),
      movies.createIndex({ genres: 1, year: -1 }),
      movies.createIndex(
        { title: 'text', overview: 'text' },
        { weights: { title: 10, overview: 2 }, default_language: 'none' }
      ),
    ]);

    const series = db.collection('series');
    await Promise.all([
      series.createIndex({ id: 1 }, { unique: true }),
      series.createIndex({ rating: -1 }),
      series.createIndex({ year: -1, rating: -1 }),
      series.createIndex({ genres: 1, rating: -1 }),
      series.createIndex({ genres: 1, year: -1 }),
      series.createIndex(
        { title: 'text', overview: 'text' },
        { weights: { title: 10, overview: 2 }, default_language: 'none' }
      ),
    ]);
    indexesEnsured = true;
  } catch (err) {
    console.warn('[MongoDB] Index creation warning:', err);
  }
}

